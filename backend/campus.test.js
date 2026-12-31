import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import User from "./models/User.js";
import campus from "./routes/campusRoutes.js";
import admin from "./routes/adminRoutes.js";
import auth from "./routes/authRoutes.js";
import token from "./utils/generateToken.js";

test("college verification, isolated rosters, eligibility and placement", { skip: process.env.TEST_MONGO !== "1" }, async t => {
  process.env.JWT_SECRET = randomUUID();
  const db = "campus_test_" + randomUUID();
  await mongoose.connect("mongodb://127.0.0.1:27017/" + db);
  t.after(async () => {
    if (mongoose.connection.name === db) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const app = express();
  app.use(express.json(), cookieParser());
  app.use("/auth", auth);
  app.use("/admin", admin);
  app.use("/campus", campus);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const call = (user, path, body, method) => fetch("http://127.0.0.1:" + server.address().port + path, {
    method: method || (body ? "POST" : "GET"),
    headers: { cookie: user ? "token=" + token(user._id) : "", "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const [boss, other, one, two] = await User.create(["admin","tpo","student","student"].map((role,i) => ({
    fullName: "Demo", email: i+"@example.org", password: "fixture", role, isVerified: true,
  })));
  const form = { fullName: "Office", role: "tpo", password: "fixture123", email: "office@example.org", isVerified: true };
  assert.equal((await call(null,"/auth/register",form)).status,400);
  assert.equal((await call(null,"/auth/register",{ ...form, college: "Demo College" })).status,201);
  const login = await call(null,"/auth/login",form);
  assert.equal((await login.json()).user.role,"tpo");
  const officer = await User.findOne({email: form.email});
  const path = "/campus/office";
  async function approve(value) {
    const { updatedAt } = await User.findById(officer._id);
    const response = await call(boss,"/admin/users/"+officer._id,{ updatedAt, field: "isVerified", value }, "PATCH");
    assert.equal(response.status,204);
  }
  assert.equal((await call(officer,path)).status,403);
  assert.equal((await call(one,path)).status,403);
  await approve(true);
  const office = async () => (await call(officer,path)).json();
  const post = async (data, status = 204) => assert.equal((await call(officer,path,data)).status,status);
  const rows = [one,two].map((u,i) => ({ name: "Demo", email: u.email, branch: i ? "IT" : "CSE", cgpa: 8-i, backlogs: i }));
  await post({ type:"import", rows: [rows[0],rows[0]] },400);
  await post({ type:"import", rows });
  await post({ type:"drive", title:"Developer", company:"Demo", branches:["CSE"], min:8, max:0, deadline:new Date(Date.now()+600000).toISOString() });
  await post({ type:"notice", text:"Practice tomorrow" });
  const state = await office();
  const drive = state.drives[0]._id;
  const member = state.roster[0]._id;
  const student = async u => (await call(u,"/campus")).json();
  assert.equal((await student(one))[0].notices,undefined);
  for (const [i,u] of [one,two].entries()) {
    assert.equal((await call(u,"/campus",{ campus: state._id })).status,204);
    assert.equal((await call(u,"/campus",{ campus: state._id, drive })).status,403);
    const verify = { type:"verify", member:state.roster[i]._id, verified:true };
    assert.equal((await call(other,path,verify)).status,404);
    await post(verify);
  }
  assert.equal((await student(one))[0].notices.length,1);
  assert.equal((await student(two))[0].drives[0].reasons.length,3);
  assert.equal((await call(two,"/campus",{ campus: state._id, drive })).status,403);
  assert.deepEqual((await office()).drives[0].eligible,[member]);
  for (let i=0;i<2;i++) assert.equal((await call(one,"/campus",{ campus: state._id, drive })).status,204);
  assert.equal((await office()).drives[0].registered.length,1);
  await post({type:"placement",member,drive,placed:true});
  assert.equal((await student(one))[0].drives[0].placed,true);
  await approve(false);
  assert.equal((await call(officer,path)).status,403);
  assert.deepEqual(await student(one),[]);
});
