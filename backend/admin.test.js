import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import express from "express";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import User from "./models/User.js";
import Job from "./models/Job.js";
import admin from "./routes/adminRoutes.js";
import jobs from "./routes/jobRoutes.js";
import recruiters from "./routes/recruiterRoutes.js";
import token from "./utils/generateToken.js";
import { trackCompletion } from "./utils/trackCompletion.js";

test("admin controls", { skip: process.env.TEST_MONGO !== "1" }, async t => {
  process.env.JWT_SECRET = randomUUID();
  const db = "campuspilot_admin_test_" + randomUUID();
  await mongoose.connect("mongodb://127.0.0.1:27017/" + db, { serverSelectionTimeoutMS: 3500 });
  t.after(async () => {
    if (mongoose.connection.name === db) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const app = express();
  app.use(express.json(), cookieParser());
  app.use("/admin", admin);
  app.use("/jobs", jobs);
  app.use("/recruiter", recruiters);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const [owner, student, recruiter] = await User.create(["admin", "student", "recruiter"].map((role, i) =>
    ({ role, fullName: "Test", email: i + "@example.org", password: "fixture" })));
  const profile = { fullName: "Test", company: "Sample", website: "https://example.org", phone: "", designation: "",
    linkedin: "", location: "", about: "", size: "", industry: "", logo: "", roles: [], workMode: "", hiringType: "" };
  const call = (user, path, body, method = body ? "PATCH" : "GET") =>
    fetch("http://127.0.0.1:" + server.address().port + path, {
      method, headers: { cookie: "token=" + token(user._id), "content-type": "application/json" }, body: JSON.stringify(body),
    });
  async function read(user, path) {
    const response = await call(user, path);
    assert.equal(response.status, 200);
    return response.json();
  }
  const job = await Job.create({ title: "Developer", company: "Sample", recruiter: recruiter._id });
  const change = async (user, field, value) => {
    const { updatedAt } = await User.findById(user._id);
    return call(owner, "/admin/users/" + user._id, { field, value, updatedAt });
  };
  await t.test("role checks and private fields", async () => {
    assert.equal((await call(student, "/admin/users")).status, 403);
    assert.equal((await call(recruiter, "/admin/overview")).status, 403);
    assert.equal((await change(owner, "blocked", true)).status, 409);
    assert.equal((await change(student, "role", true)).status, 400);
    const list = await read(owner, "/admin/users?q=0");
    assert.equal(list.total, 0);
    const students = await read(owner, "/admin/users");
    assert.equal(students.total, 1);
    assert.equal(students.items[0].password, undefined);
  });
  await t.test("company review resets after identity changes", async () => {
    assert.equal((await change(recruiter, "companyVerified", true)).status, 409);
    assert.equal((await call(recruiter, "/recruiter/profile", profile, "PUT")).status, 200);
    const list = await read(owner, "/admin/users?role=recruiter&q=Sample");
    assert.equal(list.items[0].recruiter.company, "Sample");
    assert.equal((await change(recruiter, "isVerified", true)).status, 204);
    assert.equal((await change(recruiter, "companyVerified", true)).status, 204);
    assert.equal((await read(recruiter, "/recruiter/profile")).companyVerified, true);
    const updated = await call(recruiter, "/recruiter/profile", { ...profile, company: "New" }, "PUT");
    assert.equal((await updated.json()).companyVerified, false);
    assert.equal((await read(recruiter, "/recruiter/profile")).verified, false);
  });
  await t.test("moderation, blocking and stale sessions", async () => {
    for (const hidden of [true, false]) {
      const { updatedAt } = await Job.findById(job._id);
      assert.equal((await call(owner, "/admin/jobs/" + job._id, { hidden, updatedAt })).status, 204);
      assert.equal((await read(student, "/jobs")).total, hidden ? 0 : 1);
      assert.equal((await call(student, "/jobs/" + job._id)).status, hidden ? 404 : 200);
    }
    assert.equal((await change(recruiter, "blocked", true)).status, 204);
    assert.equal((await call(recruiter, "/jobs/manage")).status, 403);
    assert.equal((await read(student, "/jobs")).total, 0);
    assert.equal((await change(recruiter, "blocked", false)).status, 204);
    assert.equal((await call(recruiter, "/jobs/manage")).status, 403);
    assert.equal((await read(student, "/jobs")).total, 1);
  });
  await t.test("aggregate AI usage and failures", async () => {
    const client = { chat: { completions: { create: async () => ({ usage: { total_tokens: 18 } }) } } };
    await trackCompletion(client, "Learning", {});
    client.chat.completions.create = async () => { throw new Error("mock"); };
    await assert.rejects(trackCompletion(client, "Learning", {}));
    const stats = await read(owner, "/admin/overview");
    assert.equal(stats.students, 1);
    assert.deepEqual(stats.usage, [{ _id: "Learning", requests: 2, failures: 1, tokens: 18 }]);
  });
});
