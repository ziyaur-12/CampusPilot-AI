import { z } from "zod";
import User from "../models/User.js";

const text = z.string().trim().max(120);
const web = z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500)]);
const logo = z.string().max(65000).refine(value => {
  if (!value) return true;
  if (!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value)) return false;
  const bytes = Buffer.from(value.split(",")[1], "base64");
  return bytes.length > 100 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9;
}, "Choose a valid logo.");

const schema = z.strictObject({
  fullName: text.min(1),
  designation: text,
  phone: z.string().trim().max(25).regex(/^[+()\d .-]*$/)
    .refine(value => !value || /^\d{7,15}$/.test(value.replace(/\D/g, "")), "Use 7 to 15 digits."),
  linkedin: web,
  company: text,
  industry: text,
  location: text,
  website: web,
  size: z.enum(["", "1-10", "11-50", "51-200", "201-1000", "1001+"]),
  about: z.string().trim().max(1500),
  logo,
  roles: z.array(text.min(1)).max(20).transform(values => [...new Set(values)]),
  workMode: z.enum(["", "On-site", "Hybrid", "Remote", "Flexible"]),
  hiringType: z.enum(["", "Internships", "Full-time", "Both"]),
});

function present(user) {
  const { savedAt, ...details } = user.recruiter?.toObject() || {};
  const profile = { fullName: user.fullName, ...details };
  const fields = {
    "Job title": profile.designation,
    Company: profile.company,
    Industry: profile.industry,
    Headquarters: profile.location,
    "Company website": profile.website,
    "Company description": profile.about,
    "Target roles": profile.roles?.length,
    "Work mode": profile.workMode,
    "Hiring type": profile.hiringType,
  };
  const missing = Object.keys(fields).filter(label => !fields[label]);
  return { profile, verified: user.isVerified, companyVerified: user.companyVerified, email: user.email, savedAt: savedAt || null,
    missing, percent: Math.round(100 * (1 - missing.length / Object.keys(fields).length)) };
}

const selection = "fullName email isVerified companyVerified +recruiter";
const owner = req => ({ _id: req.user._id, role: "recruiter" });

export async function getProfile(req, res) {
  const user = await User.findOne(owner(req)).select(selection);
  if (!user) return res.sendStatus(404);
  res.json(present(user));
}

export async function updateProfile(req, res) {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issue = result.error.issues[0];
    return res.status(400).json({ message: "Check " + (issue.path[0] || "profile") + ". " + issue.message });
  }
  const { fullName, ...details } = result.data;
  const previous = await User.findOne(owner(req)).select("+recruiter");
  if (!previous) return res.sendStatus(404);
  const changes = { fullName, recruiter: { ...details, savedAt: new Date() } };
  if (previous.fullName !== fullName || ["phone", "linkedin", "designation", "company"].some(k => previous.recruiter?.[k] !== details[k])) {
    changes.isVerified = false;
  }
  if (["company", "website", "location", "industry", "logo", "about", "size"].some(k => previous.recruiter?.[k] !== details[k])) {
    changes.companyVerified = false;
  }
  const user = await User.findOneAndUpdate({ ...owner(req), updatedAt: previous.updatedAt },
    { $set: changes },
    { returnDocument: "after", runValidators: true }).select(selection);
  if (!user) return res.sendStatus(404);
  res.json(present(user));
}
