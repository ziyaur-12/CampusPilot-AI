import test from "node:test";
import assert from "node:assert/strict";
import { grade } from "./utils/codeRunner.js";
import { challenges } from "./utils/challenges.js";

test("sandbox has no Node globals and limits loops", async () => {
  const run = code => grade(challenges[0], "javascript", code, false);
  const safe = await run("function solve(){return typeof process === 'undefined' && typeof require === 'undefined' ? 1 : 0}");
  assert.equal(safe.examples[0].value, 1);
  assert.match((await run("while(true){}")).examples[0].error, /Time limit/);
  assert.equal((await run("function solve(")).passed, 0);
});

test("remote runner wraps all four languages and keeps hidden output private", async t => {
  const saved = process.env.JUDGE0_URL;
  process.env.JUDGE0_URL = "http://localhost:2358";
  t.after(() => { if (saved) process.env.JUDGE0_URL = saved; else delete process.env.JUDGE0_URL; });
  t.mock.method(globalThis, "fetch", async (_, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.enable_network, false);
    assert.ok(body.source_code.includes("solve"));
    return Response.json({ status: { id: 3 }, stdout: "6" });
  });
  for (const lang of ["c", "cpp", "java", "python"]) {
    const result = await grade(challenges[0], lang, "sample", true);
    assert.equal(result.total, 8);
    assert.equal(result.examples.length, 2);
  }
});

test("reference solutions pass all daily challenges", async () => {
  const expressions = [
    "a.reduce((x,y)=>x+y)", "a.filter(x=>!(x%2)).length", "Math.max(...a)", "new Set(a).size",
    "Math.max(0,...a.map((x,i)=>x-Math.min(...a.slice(0,i+1))))",
    "Math.max(...a.flatMap((_,i)=>a.slice(i).map((_,j)=>a.slice(i,i+j+1).reduce((x,y)=>x+y))))",
    "a.flatMap((x,i)=>a.slice(0,i).filter(y=>y===-x)).length",
  ];
  for (const [i,p] of challenges.entries()) {
    const result = await grade(p, "javascript", "function solve(a){return " + expressions[i] + "}", true);
    assert.equal(result.passed, 8, p.title);
  }
});

test("RapidAPI uses the fixed Judge0 host and keeps the key out of the body", async t => {
  const saved = process.env.JUDGE0_RAPIDAPI_KEY;
  process.env.JUDGE0_RAPIDAPI_KEY = "test-key";
  t.after(() => { if (saved) process.env.JUDGE0_RAPIDAPI_KEY = saved; else delete process.env.JUDGE0_RAPIDAPI_KEY; });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(new URL(url).hostname, "judge0-ce.p.rapidapi.com");
    assert.equal(options.headers["X-RapidAPI-Key"], "test-key");
    assert.equal(options.headers["X-RapidAPI-Host"], new URL(url).hostname);
    if (!options.body) return Response.json({ status: { id: 3 }, stdout: "6" });
    assert.ok(!options.body.includes("test-key"));
    return Response.json({ token: "sample" });
  });
  assert.equal((await grade(challenges[0], "python", "sample", false)).passed, 1);
});
