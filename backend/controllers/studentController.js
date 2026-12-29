import Submission from "../models/Submission.js";
import Interview from "../models/Interview.js";
import { readiness } from "../utils/readiness.js";
import Learning from "../models/Learning.js";
import { z } from "zod";
import User from "../models/User.js";
import Application from "../models/Application.js";
import Resume from "../models/Resume.js";

const text = z.string().trim().min(1).max(120);
const link = z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500)]);
const skills = z.array(text.max(60)).max(30).transform(values => [...new Set(values)]);
const schema = z.strictObject({
  fullName: text,
  avatar: z.union([z.literal(""), z.string().max(45000)
    .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/)]),
  location: z.string().trim().max(120),
  phone: z.string().trim().regex(/^(?:[+()0-9 .-]{7,22})?$/)
    .refine(value => !value || value.replace(/\D/g, "").length >= 7),
  goal: z.string().trim().max(120),
  bio: z.string().trim().max(600),
  linkedin: link, github: link, portfolio: link,
  technical: skills, soft: skills,
  education: z.array(z.strictObject({
    college: text, degree: text, year: z.string().regex(/^(19|20)\d{2}$/),
  })).max(8),
  projects: z.array(z.strictObject({
    title: text, description: text.max(600), link,
  })).max(10),
  experience: z.array(z.strictObject({
    company: text, role: text, duration: text, description: z.string().trim().max(600),
  })).max(10),
});

function profileData(user) {
  const { fullName, avatar, profile = {} } = user.toObject({ versionKey: false });
  for (const key of ["education", "projects", "experience"]) {
    for (const row of profile[key] || []) delete row._id;
  }
  return { fullName, avatar, ...profile };
}

export function progress(profile) {
  const sections = {
    "Full name": profile.fullName,
    "Career goal": profile.goal,
    "About me": profile.bio,
    Education: profile.education?.length,
    "Technical skills": profile.technical?.length,
    "Soft skills": profile.soft?.length,
    "Project or experience": profile.projects?.length || profile.experience?.length,
    "Professional link": profile.linkedin || profile.github || profile.portfolio,
  };
  const missing = Object.keys(sections).filter(key => !sections[key]);
  return { percent: Math.round(100 * (1 - missing.length / Object.keys(sections).length)), missing };
}

export async function getProfile(req, res) {
  const user = await User.findById(req.user._id).select("+profile -password");
  const profile = profileData(user);
  res.json({ profile, progress: progress(profile) });
}

export async function saveProfile(req, res) {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issue = result.error.issues[0];
    return res.status(400).json({ message: "Check " + (issue.path.join(" ") || "profile") + ". " + issue.message });
  }
  const { fullName, avatar, ...profile } = result.data;
  const user = await User.findOneAndUpdate(
    { _id: req.user._id, role: "student" },
    { $set: { fullName, avatar, profile },
      $push: { profileUpdates: { $each: [new Date()], $slice: -8 } } },
    { returnDocument: "after", runValidators: true }
  ).select("+profile -password");
  if (!user) return res.sendStatus(404);
  const saved = profileData(user);
  res.json({ profile: saved, progress: progress(saved) });
}

export async function getDashboard(req, res) {
  const owner = { user: req.user._id };
  const [user, count, uploads, analyses, matches, applications, learning, mocks, coding] = await Promise.all([
    User.findById(owner.user).select("+profile +profileUpdates -password"),
    Resume.countDocuments(owner),
    Resume.find(owner).sort({ createdAt: -1 }).limit(8).select("createdAt").lean(),
    Resume.find({ ...owner, "analysis.analyzedAt": { $ne: null } })
      .sort({ "analysis.analyzedAt": -1 }).limit(8).select("analysis.atsScore analysis.analyzedAt").lean(),
    Resume.find({ ...owner, "jobMatch.analyzedAt": { $ne: null } })
      .sort({ "jobMatch.analyzedAt": -1 }).limit(8).select("jobMatch.matchScore jobMatch.analyzedAt").lean(),
    Application.find({ student: owner.user }).sort({ createdAt: -1 }).limit(8).select("createdAt").lean(),
    Learning.findOne({ student: owner.user }).select({ plans: { $slice: -1 }, "quiz.score": 1, "quiz.topic": 1, attempts: 1 }).lean(),
    Interview.find({ student: owner.user, completedAt: { $ne: null } })
      .sort({ completedAt: -1 }).limit(200).select("completedAt score role weaknesses").lean(),
    Submission.findOne({ student: owner.user }).sort({ createdAt: -1 }).select("score").lean(),
  ]);
  const plan = learning?.plans?.at(-1);
  const activity = [
    ...user.profileUpdates.map(at => ({ at, label: "Profile saved" })),
    ...applications.map(row => ({ at: row.createdAt, label: "Job application submitted" })),
    ...uploads.map(row => ({ at: row.createdAt, label: "Resume uploaded" })),
    ...analyses.map(row => ({ at: row.analysis.analyzedAt, label: "Resume analyzed" })),
    ...matches.map(row => ({ at: row.jobMatch.analyzedAt, label: "Job description compared" })),
    { at: user.createdAt, label: "Account created" },
  ].filter(item => item.at).sort((a, b) => b.at - a.at).slice(0, 8);
  res.json({
    progress: progress(profileData(user)), count, activity,
    readiness: readiness({ learning, mocks, coding, goal: user.profile?.goal,
      ats: analyses[0]?.analysis.atsScore, match: matches[0]?.jobMatch.matchScore }),
    learning: { goal: plan?.goal, total: plan?.tasks.length, done: plan?.tasks.filter(task => task.done).length,
      score: learning?.quiz?.score },
    ats: analyses[0]?.analysis.atsScore ?? null,
    match: matches[0]?.jobMatch.matchScore ?? null,
  });
}
