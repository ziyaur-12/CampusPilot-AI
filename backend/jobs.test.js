import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { unlink } from "node:fs/promises";
import express from "express";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import User from "./models/User.js";
import Job from "./models/Job.js";
import Application from "./models/Application.js";
import jobs from "./routes/jobRoutes.js";
import resumes from "./routes/resumeRoutes.js";
import token from "./utils/generateToken.js";

test("job portal", { skip: process.env.TEST_MONGO !== "1" }, async t => {
  process.env.JWT_SECRET = randomUUID();
  const name = "campuspilot_jobs_test_" + randomUUID();
  await mongoose.connect("mongodb://127.0.0.1:27017/" + name, { serverSelectionTimeoutMS: 3500 });
  t.after(async () => {
    if (mongoose.connection.name === name) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await Application.init();
  const app = express();
  app.use(express.json(), cookieParser());
  app.use("/jobs", jobs);
  app.use("/resume", resumes);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const [owner, peer, student, other] = await User.create(
    ["recruiter", "recruiter", "student", "student"].map((role, i) => ({
      fullName: "Person " + i, email: i + "@example.org", role, password: "fixture",
      recruiter: i === 0 ? { company: "Sample Labs" } : undefined,
    })));
  const auth = user => ({ cookie: "token=" + token(user._id) });
  function request(user, url, method = "GET", body) {
    return fetch(base + "/jobs" + url, { method, headers: { ...auth(user), "content-type": "application/json" },
      body: JSON.stringify(body) });
  }
  const read = async (user, url) => {
    const response = await request(user, url);
    assert.equal(response.status, 200);
    return response.json();
  };
  const listing = { title: "Engineer", location: "Delhi", workMode: "Hybrid", jobType: "Internship",
    description: "Build tools", skills: ["C++"], deadline: "2099-09-01" };
  assert.equal((await fetch(base + "/jobs")).status, 401);
  assert.equal((await request(student, "", "POST", listing)).status, 403);
  assert.equal((await request(peer, "", "POST", listing)).status, 400);
  assert.equal((await request(owner, "", "POST", { ...listing, deadline: "2001-01-01" })).status, 400);
  const created = await request(owner, "", "POST", listing);
  assert.equal(created.status, 201);
  const job = await created.json();
  const path = "/" + job._id;
  assert.equal(job.company, "Sample Labs");
  await t.test("listing edits, search and saved jobs", async () => {
    assert.equal((await request(peer, path, "PUT", listing)).status, 404);
    assert.equal((await request(owner, path, "PUT", { ...listing, title: "Developer" })).status, 200);
    const result = await read(student, "?q=C%2B%2B&workMode=Hybrid&location=del&jobType=Internship");
    assert.equal(result.total, 1);
    assert.equal(result.jobs[0].title, "Developer");
    assert.equal((await read(student, "?workMode=Remote")).total, 0);
    assert.equal((await request(student, path + "/save", "PUT")).status, 200);
    assert.equal((await read(student, "?saved=true")).total, 1);
    assert.equal((await read(other, "?saved=true")).total, 0);
    assert.equal((await read(student, path)).saved, true);
  });

  const form = new FormData();
  const bytes = "%PDF-1.4\n%Synthetic upload fixture\n%%EOF";
  form.append("resume", new Blob([bytes], { type: "application/pdf" }), "example.pdf");
  const upload = await fetch(base + "/resume/upload", { method: "POST", headers: auth(student), body: form });
  assert.equal(upload.status, 201);
  const { resume } = await upload.json();
  t.after(() => unlink(resume.filePath));
  const payload = { resumeId: resume._id };
  await t.test("only owned resumes can be submitted, including parallel requests", async () => {
    assert.equal((await read(student, "/resumes"))[0].originalName, "example.pdf");
    assert.equal((await read(other, "/resumes")).length, 0);
    assert.equal((await request(other, path + "/apply", "POST", payload)).status, 404);
    const responses = await Promise.all([1, 2].map(() => request(student, path + "/apply", "POST", payload)));
    assert.deepEqual(responses.map(row => row.status).sort(), [201, 409]);
    assert.equal((await read(student, path)).applied, true);
    assert.equal((await read(student, "/applications"))[0].status, "Applied");
    assert.equal((await read(other, "/applications")).length, 0);
    assert.equal((await read(owner, "/manage"))[0].applicants, 1);
    assert.equal((await read(peer, "/manage")).length, 0);
  });
  await t.test("applicants and file downloads are private to the listing owner", async () => {
    const url = path + "/applicants";
    const [row] = await read(owner, url);
    assert.equal(row.student.email, student.email);
    assert.equal(row.student.password, undefined);
    assert.equal((await request(peer, url)).status, 404);
    const file = url + "/" + row._id + "/resume";
    assert.equal((await request(peer, file)).status, 404);
    assert.equal((await request(student, file)).status, 403);
    assert.equal(await (await request(owner, file)).text(), bytes);
  });
  await t.test("closed and expired listings stop accepting applications", async () => {
    assert.equal((await request(peer, path + "/close", "PATCH")).status, 404);
    assert.equal((await request(owner, path + "/close", "PATCH")).status, 200);
    const expired = await Job.create({ ...listing, company: "Sample", recruiter: owner._id, deadline: new Date(0) });
    assert.equal((await request(student, "/" + expired._id + "/apply", "POST", payload)).status, 409);
    assert.equal((await request(student, path + "/apply", "POST", payload)).status, 409);
    assert.equal((await read(student, "")).total, 0);
    assert.equal((await read(student, "?saved=true")).jobs[0].closed, true);
    assert.equal((await request(student, path + "/save", "DELETE")).status, 200);
    assert.equal((await read(student, "?saved=true")).total, 0);
    assert.equal((await read(student, "/applications"))[0].job.closed, true);
  });
});
