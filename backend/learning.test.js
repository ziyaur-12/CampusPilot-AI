import assessments from "./routes/assessmentRoutes.js";
import { Attempt } from "./models/Assessment.js";
import portfolios from "./routes/portfolioRoutes.js";
import simulations from "./routes/simulationRoutes.js";
import interviews from "./routes/interviewRoutes.js";
import Resume from "./models/Resume.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import express from "express";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import User from "./models/User.js";
import learning from "./routes/learningRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import token from "./utils/generateToken.js";

test("student learning with mock Groq", { skip: process.env.TEST_MONGO !== "1" }, async t => {
  process.env.JWT_SECRET = randomUUID();
  process.env.GROQ_API_KEY = "mock";
  const db = "campuspilot_learning_test_" + randomUUID();
  await mongoose.connect("mongodb://127.0.0.1:27017/" + db, { serverSelectionTimeoutMS: 3500 });
  t.after(async () => {
    if (mongoose.connection.name === db) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const app = express();
  app.use(express.json(), cookieParser());
  app.use("/learning/assessments", assessments);
  app.use("/learning/portfolio", portfolios);
  app.use("/learning/simulations", simulations);
  app.use("/learning/interviews", interviews);
  app.use("/learning", learning);
  app.use("/student", studentRoutes);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const local = globalThis.fetch;
  let prompt, reply;
  t.mock.method(globalThis, "fetch", async (_, options) => {
    prompt = JSON.parse(JSON.parse(options.body).messages[1].content);
    return Response.json({ choices: [{ message: { content: Array.isArray(reply) ? reply.shift() : reply } }] });
  });
  const [one, two, recruiter] = await User.create(["student", "student", "recruiter"].map((role, i) =>
    ({ role, fullName: "Private Name", email: i + "@example.org", password: "fixture",
      profile: { goal: "Developer", technical: ["JS"], phone: "123456789" } })));
  const call = (user, path = "", body, method = body ? "POST" : "GET") =>
    local("http://127.0.0.1:" + server.address().port + (path === "/dashboard" ? "/student" : "/learning") + path,
      { method, headers: { cookie: "token=" + token(user._id), "content-type": "application/json" }, body: JSON.stringify(body) });
  async function json(...args) {
    const response = await call(...args);
    assert.equal(response.status, 200);
    return response.json();
  }

  await t.test("timed aptitude, private grading, conflicts and recruiter ownership", async () => {
    const path = "/assessments";
    const options = { track: "TCS", size: 10, negative: true };
    const manage = path + "/manage";
    const start = path + "/start";
    const other = await User.create({ role: "recruiter", email: "assessment-owner@example.org", fullName: "Other", password: "fixture" });
    assert.equal((await call(recruiter,path)).status,403);
    assert.equal((await call(one,manage)).status,403);
    assert.equal((await call(one,start,{ ...options, size: 11 })).status,400);
    const a = await json(one,start,options);
    const url = path + "/" + a._id;
    assert.equal(a.questions.length,10);
    assert.equal(a.questions[0].correct,undefined);
    assert.equal(a.questions[0].explanation,undefined);
    assert.equal((await call(two,url)).status,404);
    assert.equal((await call(one,start,options)).status,409);
    const stored = await Attempt.findById(a._id);
    const update = { answers: a.answers, flags: a.flags, current: 2, revision: a.revision, submit: false };
    update.answers[0] = stored.questions[0].correct;
    update.answers[1] = (stored.questions[1].correct + 1) % 4;
    update.flags[1] = true;
    assert.equal((await call(one,url,{ ...update, score: 10 },"PUT")).status,400);
    const saved = await json(one,url,update,"PUT");
    assert.equal((await call(one,url,update,"PUT")).status,409);
    const resumed = (await json(one,path)).active;
    assert.equal(resumed.current,2);
    assert.equal(resumed.flags[1],true);
    assert.equal(resumed.questions[1].correct,undefined);
    const result = await json(one,url,{ ...update, revision: saved.revision, submit: true },"PUT");
    assert.deepEqual([result.correct,result.wrong,result.skipped,result.score],[1,1,8,0.75]);
    assert.ok(result.questions[0].explanation);
    const stats = await json(one,path);
    assert.equal(stats.history[0].questions,undefined);
    assert.equal(stats.topics.reduce((n,q) => n+q.hits,0),1);
    assert.equal(stats.topics.reduce((n,q) => n+q.skipped,0),8);
    assert.deepEqual((await json(two,path)).topics,[]);
    assert.equal((await json(one,url,update,"PUT")).score,0.75);
    assert.deepEqual((await json(recruiter,manage)).results,[]);
    const test = await json(recruiter,manage,{ ...options, title: "Placement practice", minutes: 10 });
    const published = (await json(one,path)).available[0];
    assert.equal(published.questions,undefined);
    const selected = { assessment: test._id };
    const timed = await json(one,start,selected);
    await Attempt.updateOne({ _id: timed._id },{ expiresAt: new Date(Date.now()-1000) });
    const late = await json(one,path + "/" + timed._id,update,"PUT");
    assert.equal(late.skipped,10);
    assert.equal(late.score,0);
    assert.equal((await call(one,start,selected)).status,409);
    assert.equal((await json(one,path)).available.length,0);
    assert.equal((await json(other,manage)).results.length,0);
    const results = (await json(recruiter,manage)).results;
    assert.equal(results.length,1);
    assert.equal(results[0].answers,undefined);
    assert.equal((await call(other,manage + "/" + test._id,{},"PATCH")).status,404);
    await json(recruiter,manage + "/" + test._id,{},"PATCH");
    assert.equal((await call(two,start,selected)).status,404);
  });

  await t.test("private portfolio draft, selective bio generation, public snapshot and unpublish", async () => {
    const path = "/portfolio";
    const url = "http://127.0.0.1:" + server.address().port + "/learning/portfolio/public/demo-name";
    const draft = { name: "Private Draft", role: "Designer", slug: "demo-name", template: "Studio",
      accent: "#334455", bio: "Design enthusiast", email: "", github: "", linkedin: "", skills: ["CSS"],
      projects: [], education: [], certifications: [], experience: [], avatar: "", resume: false };
    const put = (revision,action,fields=draft) => call(one,path,{revision,action,draft:fields},"PUT");
    assert.equal((await call(recruiter,path)).status,403);
    assert.equal((await put(-1,"publish",{...draft,github:"javascript:alert(1)"})).status,400);
    assert.equal((await put(-1,"publish",{...draft,slug:"../bad"})).status,400);
    const saved = await (await put(-1,"save")).json();
    assert.equal((await local(url)).status,404);
    assert.equal((await json(two,path)).draft,undefined);
    reply = "I work with CSS.";
    const bio = await call(one,path+"/bio", draft);
    assert.equal(bio.status,200);
    assert.equal(prompt.email,undefined);
    assert.equal(prompt.name,undefined);
    assert.equal(prompt.avatar,undefined);
    const live = await (await put(saved.revision,"publish")).json();
    assert.equal(live.published,draft.slug);
    assert.equal((await put(saved.revision,"publish")).status,409);
    assert.equal((await call(two,path,{revision:-1,action:"publish",draft},"PUT")).status,409);
    const changed = await (await put(live.revision,"save",{...draft,name:"Not public"})).json();
    assert.deepEqual(await (await local(url)).json(),draft);
    const visitor = randomUUID();
    for (let i=0;i<2;i++) assert.equal((await local(url+"/visit",{
      method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({visitor}),
    })).status,204);
    assert.equal((await json(one,path)).visitors,1);
    await User.updateOne({_id:one._id},{blocked:true});
    assert.equal((await local(url)).status,404);
    await User.updateOne({_id:one._id},{blocked:false});
    assert.equal((await put(changed.revision,"unpublish")).status,200);
    assert.equal((await local(url)).status,404);
    assert.equal((await json(one,path)).draft.name,"Not public");
  });

  await t.test("simulation drafts, access, submission, retry and public certificate", async () => {
    const path = "/simulations";
    const manage = path + "/manage";
    const form = { title: "Demo", role: "Designer", brief: "Design a menu", tasks: ["Sketch", "Test"] };
    assert.equal((await call(one, manage, form)).status, 403);
    assert.equal((await call(recruiter, manage, form)).status, 201);
    const key = (await json(recruiter, manage)).items[0]._id;
    const target = path + "/" + key;
    const other = await User.create({ fullName: "Other", role: "recruiter", email: "other@example.org", password: "fixture" });
    assert.equal((await call(other, manage + "/" + key, { published: false }, "PATCH")).status, 404);
    const body = { revision: -1, submit: false, repository: "", evidence: ["Draft", ""] };
    const draft = await json(one, target, body, "PUT");
    assert.equal(draft.certificate, undefined);
    assert.equal((await json(two,path)).work.length, 0);
    assert.equal((await json(recruiter,manage)).work.length, 0);
    assert.equal((await call(one,target,body,"PUT")).status,409);
    body.revision = draft.__v;
    body.submit = true;
    assert.equal((await call(one,target,body,"PUT")).status,400);
    body.evidence = form.tasks.map(task => task + " included a mobile menu and keyboard navigation test.");
    body.repository = "https://github.com.evil.example/user/repo";
    assert.equal((await call(one,target,body,"PUT")).status,400);
    body.repository = "https://github.com/example/demo";
    const saved = await json(one,target,body,"PUT");
    assert.equal((await json(recruiter,manage)).work.length,1);
    assert.equal((await json(other,manage)).work.length,0);
    assert.equal((await call(two,target+"/review",{})).status,404);
    assert.equal((await call(one,target,{...body, revision:saved.__v},"PUT")).status,409);
    reply = "{}";
    assert.equal((await call(one,target+"/review",{})).status,502);
    reply = ["{}", JSON.stringify({feedback: [6,9].map(points => ({points, strength:"Clear", improvement:"Test again"}))})];
    assert.equal((await json(one,target+"/review",{})).score,75);
    assert.equal(prompt.repository, undefined);
    assert.equal((await call(recruiter,manage+"/"+key,{published:false},"PATCH")).status,204);
    assert.equal((await json(one,path)).items.length,3);
    const verify = "http://127.0.0.1:" + server.address().port + "/learning/simulations/verify/";
    const record = await (await local(verify+saved.certificate)).json();
    assert.deepEqual(Object.keys(record).sort(),["certificate","completedAt","holder","role","title"]);
    assert.equal((await local(verify+randomUUID())).status,404);
  });

  await t.test("English Coach requires five rewrites and persists the report", async () => {
    const questions = Array.from({ length: 5 }, (_, i) => "Prompt " + i);
    reply = JSON.stringify({ questions });
    const response = await call(one, "/interviews", { role: "Developer", type: "English Coach", difficulty: "Beginner" });
    assert.equal(response.status, 201);
    const row = await response.json();
    const path = "/interviews/" + row._id;
    const saved = await json(one, path + "/answers", { revision: row.__v, answers: questions.map(() => "I build app") }, "PUT");
    const body = { revision: saved.__v };
    const feedback = questions.map(() => ({ points: 6, advice: "Article add karo." }));
    const report = { feedback, strengths: ["Focus"], weaknesses: ["Grammar"], nextSteps: ["Practice"] };
    reply = JSON.stringify(report);
    assert.equal((await call(one, path + "/evaluate", body)).status, 502);
    report.feedback.forEach(item => item.rewrite = "I build an app.");
    reply = JSON.stringify(report);
    assert.equal((await json(one, path + "/evaluate", body)).score, 60);
    assert.equal((await json(one, "/interviews"))[0].feedback[0].rewrite, "I build an app.");
  });

  await t.test("mock interview ownership, resume selection and report scoring", async () => {
    const settings = { role: "Developer", type: "Resume", difficulty: "Beginner", company: "Example" };
    assert.equal((await call(recruiter, "/interviews")).status, 403);
    assert.equal((await call(one, "/interviews", settings)).status, 400);
    const resume = await Resume.create({ user: two._id, fileName: "private.pdf", filePath: "fixture" });
    assert.equal((await call(one, "/interviews", { ...settings, resumeId: resume._id })).status, 404);
    const questions = Array.from({ length: 5 }, (_, i) => "Question " + i);
    reply = JSON.stringify({ questions });
    const created = await call(one, "/interviews", { ...settings, type: "Technical" });
    assert.equal(created.status, 201);
    assert.equal(prompt.company, "Example");
    const initial = await created.json();
    const base = "/interviews/" + initial._id;
    const answers = questions.map(q => "Answer " + q);
    const first = { revision: initial.__v, answers: answers.slice(0, 1) };
    assert.equal((await call(two, base + "/answers", first, "PUT")).status, 404);
    const partial = await json(one, base + "/answers", first, "PUT");
    assert.equal((await call(one, base + "/answers", first, "PUT")).status, 409);
    assert.equal((await call(one, base + "/evaluate", { revision: partial.__v })).status, 400);
    assert.equal((await json(one, "/interviews"))[0].answers.length, 1);
    const saved = await json(one, base + "/answers", { revision: partial.__v, answers }, "PUT");
    reply = "{}";
    const body = { revision: saved.__v };
    assert.equal((await call(one, base + "/evaluate", body)).status, 502);
    reply = JSON.stringify({ feedback: questions.map(() => ({ points: 7, advice: "Add an example" })),
      strengths: ["Clarity"], weaknesses: ["Detail"], nextSteps: ["Explain a project"], score: 100 });
    const report = await json(one, base + "/evaluate", body);
    assert.equal(report.score, 70);
    assert.equal((await json(two, "/interviews")).length, 0);
    assert.equal((await call(one, base + "/evaluate", body)).status, 409);
    assert.equal((await json(one, "/interviews"))[0].feedback.length, 5);
  });

  await t.test("private mentor context, persisted follow-ups and clearing", async () => {
    assert.equal((await call(recruiter)).status, 403);
    assert.equal((await call(one, "/chat", { question: " " })).status, 400);
    reply = "Use a loop.";
    await json(one, "/chat", { question: "How to iterate?" });
    assert.deepEqual(prompt.profile, { goal: "Developer", skills: ["JS"] });
    await json(one, "/chat", { question: "Example?" });
    assert.equal(prompt.recent[0].answer, reply);
    assert.equal((await json(one)).chat.length, 2);
    assert.equal((await json(two)).chat.length, 0);
    await json(one, "/chat", undefined, "DELETE");
    assert.equal((await json(one)).chat.length, 0);
  });

  await t.test("plan validation, ownership and progress after reload", async () => {
    const body = { goal: "Developer", skills: ["JS"], weeks: 2, company: "Sample" };
    reply = JSON.stringify({ strengths: ["JS"], gaps: ["SQL"], companyPrep: ["Practice joins"],
      tasks: ["SQL", "Testing"].map(topic => ({ topic, exercise: "Build a demo" })),
      projects: ["Tracker", "Calendar"].map(title => ({ title, brief: "Write tests" })) });
    reply = [JSON.stringify({ tasks: [] }), reply];
    const { plans } = await json(one, "/plans", body);
    assert.equal(reply.length, 0);
    assert.equal(plans[0].tasks.length, body.weeks);
    const path = "/tasks/" + plans[0].tasks[0]._id;
    assert.equal((await call(two, path, { done: true }, "PATCH")).status, 404);
    await json(one, path, { done: true }, "PATCH");
    assert.equal((await json(one)).plans[0].tasks[0].done, true);
    assert.equal((await json(one, "/dashboard")).learning.done, 1);
    reply = "{}";
    assert.equal((await call(one, "/plans", body)).status, 502);
    assert.equal((await json(one)).plans.length, 1);
    await json(one, path, { done: false }, "PATCH");
    assert.equal((await json(one)).plans[0].tasks[0].done, false);
  });

  await t.test("quiz skips duplicate options and retains saved work on invalid batches", async () => {
    const body = { topic: "Array", difficulty: "Beginner" };
    const valid = Array.from({ length: 5 }, (_, i) => ({
      prompt: "Array question " + i, options: ["A", "B", "C", "D"], correct: 2, explanation: "Reason",
    }));
    const bad = { ...valid[0], prompt: "Bad", options: ["A", "B", "B", "D"] };
    reply = JSON.stringify({ questions: [bad, valid[0], ...valid] });
    const { quiz } = await json(one, "/quiz", body);
    assert.deepEqual(quiz.questions.map(q => q.prompt), valid.map(q => q.prompt));
    reply = JSON.stringify({ questions: [bad] });
    assert.equal((await call(one, "/quiz", body)).status, 502);
    assert.equal((await json(one)).quiz._id, quiz._id);
  });

  await t.test("quiz hides answers until grading and rejects repeat or foreign submissions", async () => {
    reply = JSON.stringify({ questions: Array.from({ length: 5 }, (_, i) => ({
      prompt: "Question " + i, options: ["A", "B", "C", "D"], correct: i % 4, explanation: "Reason",
    })) });
    const { quiz } = await json(one, "/quiz", { topic: "JS", difficulty: "Beginner" });
    assert.equal(quiz.questions[0].correct, undefined);
    assert.equal((await json(one)).quiz.questions[0].explanation, undefined);
    const path = "/quiz/" + quiz._id + "/submit";
    const answers = [0, 1, 2, 3, 1];
    assert.equal((await call(two, path, { answers })).status, 409);
    assert.equal((await call(one, path, { answers, score: 5 })).status, 400);
    assert.equal((await json(one, path, { answers })).quiz.score, 4);
    assert.equal((await json(one, "/dashboard")).learning.score, 4);
    const result = (await json(one, "/dashboard")).readiness;
    assert.equal(result.metrics[0].score, 80);
    assert.equal(result.streak, 1);
    assert.equal((await call(one, path, { answers })).status, 409);
    delete process.env.GROQ_API_KEY;
    assert.equal((await call(one, "/chat", { question: "Help" })).status, 503);
    assert.equal((await json(one)).quiz.questions[0].explanation, "Reason");
  });
});
