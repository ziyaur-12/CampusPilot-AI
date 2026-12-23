import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import User from "./models/User.js";

async function createAdmin() {
  if (!process.stdin.isTTY) throw new Error();
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  let email, password;
  try {
    email = (await rl.question("New admin email: ")).trim().toLowerCase();
    if (!z.email().safeParse(email).success) return console.error("Invalid email.");
    muted = true;
    process.stdout.write("Password (hidden, minimum 12 characters): ");
    password = await rl.question("");
    process.stdout.write("\nConfirm password: ");
    const confirmation = await rl.question("");
    process.stdout.write("\n");
    if (password !== confirmation || password.trim().length < 12 || Buffer.byteLength(password) > 72) {
      return console.error("Passwords must match and be at least 12 characters, up to 72 bytes.");
    }
  } finally { rl.close(); }
  await mongoose.connect(process.env.MONGO_URI);
  await User.init();
  if (await User.exists({ email })) return console.error("Email already registered. No changes made.");
  await User.create({ email, fullName: "Administrator", role: "admin", password: await bcrypt.hash(password, 12) });
  console.log("Admin created. Sign in at /login.");
}

try { await createAdmin(); }
catch { console.error("Admin creation failed. Check the interactive terminal and database connection."); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
