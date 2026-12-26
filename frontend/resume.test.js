import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { normalize, importProfile, pdfBlob } from "./src/components/resume-builder/resume.js";

const parse = createRequire(new URL("../backend/package.json", import.meta.url))("pdf-parse/lib/pdf-parse.js");

test("import fills gaps and preserves custom text", () => {
  const current = normalize({ personal: { fullName: "Preferred" }, skills: ["JS"], summary: "Custom" });
  const profile = { fullName: "Account", technical: ["JS", "Go"], bio: "Bio",
    education: [{ college: "College", year: "2028" }], projects: [{ title: "Demo", link: "https://example.org" }] };
  const next = importProfile(current, profile, "student@example.org");
  assert.equal(next.personal.fullName, "Preferred");
  assert.equal(next.personal.email, "student@example.org");
  assert.equal(next.summary, "Custom");
  assert.deepEqual(next.skills, ["JS", "Go"]);
  assert.equal(next.education[0].endYear, "2028");
  assert.equal(next.projects[0].github, "https://example.org");
  assert.deepEqual(importProfile(next, profile, "student@example.org"), next);
});

for (const template of ["classic", "modern", "compact", "academic", "engineer"]) {
  test(template + " exports searchable pages readable by the analyzer", async () => {
    const draft = normalize({ template, personal: { fullName: "Sample Student" },
      skills: ["Python"], education: [{ degree: "Engineering" }],
      projects: Array.from({ length: 12 }, (_, i) => ({
        title: "Project " + i, description: "Built an accessible web app. ".repeat(15),
      })),
      certifications: [{ title: "Cloud training" }], achievements: [{ description: "Won contest" }],
    });
    const pdf = await pdfBlob(draft);
    const { text, numpages } = await parse(Buffer.from(await pdf.arrayBuffer()));
    assert.ok(numpages > 1);
    for (const line of ["Sample Student", "Python", "Engineering", "Project 11", "Cloud training", "Won contest"]) {
      assert.ok(text.includes(line), line);
    }
  });
}

import { readiness } from "./src/components/resume-builder/ats.js";
test("job matching counts distinct skills and avoids JavaScript matching Java", () => {
  assert.equal(readiness(normalize()).score, 0);
  const draft = normalize({ skills: ["JavaScript", "React.js", "SQL"] });
  const result = readiness(draft, "React React Java SQL");
  assert.deepEqual(result.missing, ["java"]);
  assert.equal(result.score, 27);
  assert.equal(readiness(draft, "unrecognized").score, 10);
});
