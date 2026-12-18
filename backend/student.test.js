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
import student from "./routes/studentRoutes.js";
import token from "./utils/generateToken.js";
import { progress } from "./controllers/studentController.js";

test("profile completion does not require a photo, phone or prior employment", () => {
  assert.equal(progress({ fullName: "Test" }).percent, 13);
  assert.equal(progress({ fullName: "Test", goal: "Engineer", bio: "Student",
    education: [{}], technical: ["JS"], soft: ["Teamwork"], projects: [{}],
    github: "https://github.com/example" }).percent, 100);
});

test("student profile and dashboard with local MongoDB", {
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
  app.use(express.json(), cookieParser(), student);
  app.use("/builder", builder);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const [one, two, recruiter] = await User.create(["student", "student", "recruiter"]
    .map((role, i) => ({ role, fullName: "Test", email: i + "@example.org", password: "fixture" })));
  const request = (user, path, body) => fetch("http://127.0.0.1:" + server.address().port + path, {
    method: body ? "PUT" : "GET",
    headers: { cookie: "token=" + token(user._id), "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal((await request(recruiter, "/profile")).status, 403);
  assert.equal((await request(recruiter, "/dashboard")).status, 403);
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
  assert.equal(stats.match, 85);
  assert.equal(stats.activity.length, 5);
  const other = await dashboard(two);
  assert.equal(other.count, 0);
  assert.equal(other.ats, null);
  assert.equal(other.activity.length, 1);
  await request(one, "/profile", { ...data, projects: [] });
  assert.deepEqual((await dashboard(one)).progress.missing, ["Project or experience"]);
});
