import test from "node:test";
import assert from "node:assert/strict";
import { latexSource, compileResume, verifyPdf } from "./utils/resumeLatex.js";

test("LaTeX escapes user input and restricts formatting", () => {
  const lines = [{ style: "body", text: "\\input{private} 20% C# A&B _ $" }];
  assert.ok(latexSource({ template: "classic", lines }).includes("\\textbackslash{}input\\{private\\} 20\\% C\\# A\\&B \\_ \\$"));
  assert.throws(() => latexSource({ template: "unknown", lines }));
});
for (const template of ["classic", "modern", "academic", "engineer", "compact"]) {
  test("extract LaTeX PDF " + template, { skip: !process.env.TEST_LATEX }, async () => {
    const lines = [{ style: "name", text: "Test Student" }, { style: "heading", text: "Projects" },
      { style: "body", text: "Built a C# app for 30 users" }];
    const bytes = await compileResume(latexSource({ template, lines }));
    assert.deepEqual(await verifyPdf(bytes, lines.map(l => l.text).join(" ")), { pages: 1, coverage: 100 });
  });
}
