import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import cookieParser from "cookie-parser";
import User from "./models/User.js";
import Resume from "./models/Resume.js";
import ResumeBuilder from "./models/ResumeBuilder.js";
import auth from "./routes/authRoutes.js";
import resumes from "./routes/resumeRoutes.js";
import builder from "./routes/resumeBuilderRoutes.js";

test("account and resume access", async t => {
  process.env.JWT_SECRET = "local-test-only";
  const app = express();
  app.use(express.json(), cookieParser());
  app.use("/auth", auth);
  app.use("/resume", resumes);
  app.use("/builder", builder);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  let user;
  t.mock.method(User, "findOne", async () => user);
  t.mock.method(User, "create", async fields => user = new User(fields));
  t.mock.method(User, "findById", id => ({
    select: () => id === String(user._id) ? user : null,
  }));

  let cookie = "";
  function request(path, body, method = "POST") {
    return fetch("http://127.0.0.1:" + server.address().port + path, {
      method, headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  const details = { fullName: "Test", email: "test@example.org", password: "test-only-123" };
  await t.test("anonymous access and admin registration are denied", async () => {
    assert.equal((await request("/builder", undefined, "GET")).status, 401);
    assert.equal((await request("/auth/register", { ...details, role: "admin" })).status, 400);
  });
  for (const role of ["recruiter", "student"]) {
    await t.test(role + " registration and login", async () => {
      user = undefined;
      const registration = await request("/auth/register",
        role === "student" ? details : { ...details, role });
      assert.equal(registration.status, 201);
      const login = await request("/auth/login", details);
      assert.equal(login.status, 200);
      const header = login.headers.get("set-cookie");
      assert.match(header, /HttpOnly/);
      assert.match(header, /SameSite=Lax/);
      cookie = header.split(";")[0];
      assert.equal((await login.json()).user.role, role);
      if (role === "recruiter") {
        assert.equal((await request("/resume/analyze", {})).status, 403);
        assert.equal((await request("/builder", {})).status, 403);
      }
    });
  }
  await t.test("analysis and matching scope queries to the owner", async () => {
    const resumeId = "01234567890123456789abcd";
    const lookup = t.mock.method(Resume, "findOne", async () => null);
    for (const path of ["/resume/analyze", "/resume/match"]) {
      const result = await request(path, { resumeId, jobDescription: "Engineer" });
      assert.equal(result.status, 404);
      assert.deepEqual(lookup.mock.calls.at(-1).arguments[0], { _id: resumeId, user: user._id });
    }
    assert.equal(lookup.mock.callCount(), 2);
  });
  await t.test("writing prompts require facts and reject unsupported tasks", async () => {
    const path = "/builder/suggest";
    assert.equal((await request(path, { kind: "summary", resume: {} })).status, 400);
    assert.equal((await request(path, { kind: "other", resume: { summary: "demo" } })).status, 400);
    delete process.env.GROQ_API_KEY;
    assert.equal((await request(path, { kind: "project", resume: { projects: [{ title: "Demo" }] } })).status, 503);
  });
  await t.test("builder always keeps ownership server-side", async () => {
    const create = t.mock.method(ResumeBuilder, "create", async data => data);
    const update = t.mock.method(ResumeBuilder, "findOneAndUpdate", async () => ({}));
    const body = { summary: "Hello", user: "other", $set: { user: "other" } };
    assert.equal((await request("/builder", body)).status, 201);
    assert.deepEqual(create.mock.calls[0].arguments[0], { summary: "Hello", user: user._id });
    assert.equal((await request("/builder", body, "PUT")).status, 200);
    assert.deepEqual(update.mock.calls[0].arguments.slice(0, 2),
      [{ user: user._id }, { $set: { summary: "Hello" } }]);
  });
});
