import { suggestText } from "./controllers/resumeBuilderController.js";
import test from "node:test";
import assert from "node:assert/strict";

test("Groq suggestion excludes personal fields and returns reviewable text", async t => {
  process.env.GROQ_API_KEY = "mock-key";
  let prompt;
  t.mock.method(globalThis, "fetch", async (_, options) => {
    prompt = JSON.parse(options.body).messages[1].content;
    return Response.json({ choices: [{ message: { content: " Built a web app. " } }] });
  });
  const resume = { personal: { email: "private@example.org" },
    projects: [{ title: "Demo" }], skills: ["React"] };
  for (const kind of ["summary", "project"]) {
    let result;
    await suggestText({ body: { kind, resume } }, {
      json(data) { result = data; },
      status(code) { assert.fail("Unexpected HTTP " + code); },
    });
    assert.equal(result.suggestion, "Built a web app.");
    assert.ok(!prompt.includes("private@example.org"));
    assert.ok(prompt.includes("Demo"));
    assert.equal(prompt.includes("React"), kind === "summary");
  }
});
