import Interview from "./models/Interview.js";
import Learning from "./models/Learning.js";
import coding from "./routes/codingRoutes.js";
import { readiness } from "./utils/readiness.js";
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import User from "./models/User.js";
import Resume from "./models/Resume.js";
import builder from "./routes/resumeBuilderRoutes.js";
import recruiterRoutes from "./routes/recruiterRoutes.js";
import student from "./routes/studentRoutes.js";
import token from "./utils/generateToken.js";
import { progress } from "./controllers/studentController.js";

test("profile completion does not require a photo, phone or prior employment", () => {
  assert.equal(progress({ fullName: "Test" }).percent, 13);
  assert.equal(progress({ fullName: "Test", goal: "Engineer", bio: "Student",
    education: [{}], technical: ["JS"], soft: ["Teamwork"], projects: [{}],
    github: "https://github.com/example" }).percent, 100);
});

test("account profiles and dashboards with local MongoDB", {
  skip: process.env.TEST_MONGO !== "1",
}, async t => {
  process.env.JWT_SECRET = randomUUID();
  const dbName = "campuspilot_test_" + randomUUID();
  await mongoose.connect("mongodb://127.0.0.1:27017/" + dbName, { serverSelectionTimeoutMS: 3500 });
  t.after(async () => {
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const app = express();
  app.use(express.json(), cookieParser());
  app.use("/recruiter", recruiterRoutes);
  app.use("/coding", coding);
  app.use(student);
  app.use("/builder", builder);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const [one, two, recruiter] = await User.create(["student", "student", "recruiter"]
    .map((role, i) => ({ role, fullName: "Test", email: i + "@example.org", password: "fixture" })));
  const request = (user, path, body, method) => fetch("http://127.0.0.1:" + server.address().port + path, {
    method: method || (body ? "PUT" : "GET"),
    headers: { cookie: "token=" + token(user._id), "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal((await request(recruiter, "/profile")).status, 403);
  assert.equal((await request(recruiter, "/dashboard")).status, 403);
  await t.test("recruiter profiles are private, editable and scoped to the owner", async () => {
    const path = "/recruiter/profile";
    const peer = await User.create({ fullName: "Peer", email: "peer@example.org", password: "fixture", role: "recruiter" });
    assert.equal((await request(one, path)).status, 403);
    assert.equal((await request(two, path, {})).status, 403);
    const read = async user => (await request(user, path)).json();
    assert.equal((await read(recruiter)).percent, 0);
    const logo = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8qqKKKAP/2Q==";
    const details = { fullName: "Recruiter Name", company: "Example", industry: "Software",
      location: "Delhi", phone: "", designation: "Talent lead", size: "11-50",
      website: "https://example.org", linkedin: "", about: "We build software.",
      workMode: "Hybrid", hiringType: "Both", roles: ["Developer", "Developer"], logo };
    const response = await request(recruiter, path, details);
    assert.equal(response.status, 200);
    const saved = await read(recruiter);
    assert.equal(saved.percent, 100);
    assert.ok(saved.savedAt);
    assert.deepEqual(saved.profile, { ...details, roles: ["Developer"] });
    assert.equal((await read(peer)).profile.company, undefined);
    assert.equal((await User.findById(recruiter._id)).recruiter, undefined);
    for (const invalid of [{ user: peer._id }, { role: "admin" }, { isVerified: true },
      { logo: "not an image" }, { website: "javascript:alert(1)" }, { roles: Array(21).fill("Test") }]) {
      assert.equal((await request(recruiter, path, { ...details, ...invalid })).status, 400);
    }
    assert.equal((await request(recruiter, path, { ...details, logo: "", company: "Updated" })).status, 200);
    const updated = await read(recruiter);
    assert.equal(updated.profile.logo, "");
    assert.equal(updated.profile.company, "Updated");
  });
  await t.test("draft save, edit, reload and ownership", async () => {
    const path = "/builder";
    assert.equal((await request(recruiter, path)).status, 403);
    assert.equal((await request(one, path, { template: "unknown" })).status, 400);
    const draft = { template: "classic", personal: { fullName: "Draft" },
      achievements: [{ description: "Won contest" }], skills: ["Java"] };
    const first = await (await request(one, path, draft)).json();
    assert.equal(first.resume.personal.fullName, "Draft");
    assert.equal((await request(one, path, { summary: "Updated" })).status, 200);
    const latest = (await (await request(one, path)).json()).resume;
    assert.equal(first.resume._id, latest._id);
    assert.equal(latest.summary, "Updated");
    assert.equal(latest.achievements[0].description, "Won contest");
    assert.equal((await (await request(two, path)).json()).resume, null);
    const library = "/builder/library";
    for (const version of [true, false]) {
      const result = await request(one, library, { label: "Intern", version, data: draft }, "POST");
      assert.equal(result.status, 201);
      const { id } = await result.json();
      const url = version ? library + "/" + id : path + "?id=" + id;
      assert.equal((await request(two, url)).status, 404);
      assert.equal((await request(one, url)).status, 200);
      assert.equal((await request(one, library + "/" + id + (version ? "" : "?draft=1"), undefined, "DELETE")).status, 204);
      assert.equal((await request(one, url)).status, 404);
    }
  });
  const data = { fullName: "Student One", avatar: "", location: "", phone: "",
    goal: "Engineer", bio: "Student", technical: ["JS"], soft: ["Teamwork"],
    github: "https://github.com/example", linkedin: "", portfolio: "",
    education: [{ college: "Campus", degree: "BE", year: "2027" }],
    projects: [{ title: "Project", description: "Built a demo", link: "" }], experience: [] };
  for (const invalid of [{ role: "admin" }, { portfolio: "javascript:alert(1)" }, { avatar: "bad" }]) {
    assert.equal((await request(one, "/profile", { ...data, ...invalid })).status, 400);
  }
  assert.equal((await request(one, "/profile", data)).status, 200);
  assert.deepEqual((await (await request(one, "/profile")).json()).profile, data);
  assert.equal((await (await request(two, "/profile")).json()).profile.fullName, "Test");
  assert.equal((await User.findById(one._id)).profile, undefined);
  await Resume.create({ user: one._id, fileName: "demo", filePath: "test",
    analysis: { atsScore: 0, analyzedAt: new Date() },
    jobMatch: { matchScore: 85, analyzedAt: new Date() } });
  const dashboard = async user => (await request(user, "/dashboard")).json();
  const stats = await dashboard(one);
  assert.equal(stats.progress.percent, 100);
  assert.equal(stats.count, 1);
  assert.equal(stats.ats, 0);
  assert.equal(stats.readiness.score, 43);
  assert.equal(stats.match, 85);
  assert.equal(stats.activity.length, 5);
  const other = await dashboard(two);
  assert.equal(other.count, 0);
  assert.equal(other.readiness.score, null);
  assert.equal(other.ats, null);
  assert.equal(other.activity.length, 1);
  await t.test("coding examples, submissions, role and readiness isolation", async () => {
    assert.equal((await request(recruiter, "/coding")).status, 403);
    const catalog = async user => (await request(user, "/coding")).json();
    const problem = (await catalog(one)).problems[0];
    assert.equal(problem.examples.length, 2);
    assert.equal(problem.cases, undefined);
    const body = { language: "javascript", code: "function solve(a){return a.reduce((x,y)=>x+y)}", problem: problem.id };
    const run = async action => (await request(one, "/coding", { ...body, action }, "POST")).json();
    assert.equal((await run("run")).passed, 2);
    assert.equal((await catalog(one)).history.length, 0);
    assert.equal((await run("submit")).passed, 8);
    assert.equal((await catalog(one)).history.length, 1);
    assert.equal((await catalog(two)).history.length, 0);
    assert.equal((await dashboard(one)).readiness.score, 62);
    assert.equal((await dashboard(two)).readiness.score, null);
  });
  await t.test("company tracks count only saved student work, including zero scores", async () => {
    const tracks = async user => (await request(user, "/companies")).json();
    assert.equal((await request(recruiter, "/companies")).status, 403);
    const [first] = await tracks(one);
    assert.equal(first.code.solved, true);
    await Learning.create({ student: one._id, plans: [{ company: "tcs", goal: "Developer" }],
      attempts: first.quizzes.map(q => ({ topic: q.topic, score: 0, at: new Date() })) });
    await Interview.create(["HR", "Technical"].map(type => ({
      student: one._id, company: " TCS ", type, role: "Developer", score: 70, completedAt: new Date(),
    })));
    const [tcs, infosys] = await tracks(one);
    assert.equal(tcs.done, 6);
    assert.equal(tcs.quizzes[0].score, 0);
    assert.equal(infosys.done, 0);
    assert.equal((await tracks(two))[0].done, 0);
  });
  await request(one, "/profile", { ...data, projects: [] });
  assert.deepEqual((await dashboard(one)).progress.missing, ["Project or experience"]);
});

test("readiness counts IST practice dates once and separates weekly results", () => {
  const attempts = [
    { topic: "SQL", score: 0, at: "2026-12-21T01:00Z" },
    { topic: "sql", score: 5, at: "2026-12-27T18:29Z" },
    { topic: "Java", score: 3, at: "2026-12-27T18:30Z" },
  ];
  const mocks = [
    { role: "Developer", completedAt: "2026-12-28T03:00Z", score: 80 },
    { role: "developer", completedAt: "2026-12-27T05:00Z", score: 40 },
  ];
  const result = readiness({ learning: { attempts }, mocks }, "2026-12-28T09:00Z");
  assert.equal(result.streak, 2);
  assert.equal(result.score, 70);
  assert.deepEqual(result.weak.map(a => a.topic), ["Java"]);
  assert.deepEqual(result.weeks.map(w => w.score), [null, null, null, null, 0, 70]);
  assert.deepEqual(result.roles, [{ role: "Developer", count: 2, score: 80 }]);
  assert.equal(readiness({ learning: { attempts } }, "2026-12-30T09:00Z").streak, 0);
});
