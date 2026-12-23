import path from "node:path";
import { access } from "node:fs/promises";
import { z } from "zod";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import Resume from "../models/Resume.js";
import User from "../models/User.js";

const text = z.string().trim().min(1).max(150);
const workMode = z.enum(["On-site", "Hybrid", "Remote"]);
const jobType = z.enum(["Internship", "Full-time"]);
const listing = z.strictObject({
  title: text, location: text, workMode, jobType,
  pay: z.string().trim().max(100).default(""),
  skills: z.array(text).max(30).default([]),
  description: z.string().trim().min(1).max(10000),
  deadline: z.union([z.iso.date(), z.literal("")]).default("")
    .transform(day => day ? new Date(day + "T23:59:59.999+05:30") : null)
    .refine(value => !value || value > new Date(), "Choose today or a later date."),
});
async function visible() {
  const blocked = await User.distinct("_id", { role: "recruiter", blocked: true });
  return { hidden: { $ne: true }, recruiter: { $nin: blocked } };
}
const open = () => ({ hidden: { $ne: true }, closed: false, $or: [{ deadline: null }, { deadline: { $gt: new Date() } }] });
const owned = req => ({ _id: req.params.id, recruiter: req.user._id });
const missing = res => res.status(404).json({ message: "Listing or application not found." });
const invalid = (res, result) => {
  const issue = result.error.issues[0];
  return res.status(400).json({ message: "Check " + (issue.path[0] || "fields") + ". " + issue.message });
};
function view(job) {
  const { recruiter, __v, ...fields } = job;
  return { ...fields, closed: Boolean(job.hidden) || job.closed || Boolean(job.deadline && job.deadline <= new Date()) };
}

export async function publish(req, res) {
  const result = listing.safeParse(req.body);
  if (!result.success) return invalid(res, result);
  const user = await User.findById(req.user._id).select("+recruiter");
  const company = user.recruiter?.company;
  if (!company) return res.status(400).json({ message: "Save a company name in your recruiter profile first." });
  const job = await Job.create({ ...result.data, company, recruiter: req.user._id });
  res.status(201).json(view(job.toObject()));
}

export async function edit(req, res) {
  const result = listing.safeParse(req.body);
  if (!result.success) return invalid(res, result);
  const job = await Job.findOneAndUpdate({ ...owned(req), ...open() }, { $set: result.data },
    { returnDocument: "after", runValidators: true }).lean();
  if (!job) return missing(res);
  res.json(view(job));
}

export async function close(req, res) {
  const job = await Job.findOneAndUpdate(owned(req), { $set: { closed: true } }, { returnDocument: "after" }).lean();
  if (!job) return missing(res);
  res.json(view(job));
}

export async function manage(req, res) {
  const jobs = await Job.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([
    { $match: { job: { $in: jobs.map(row => row._id) } } },
    { $group: { _id: "$job", total: { $sum: 1 } } },
  ]);
  const totals = new Map(counts.map(row => [String(row._id), row.total]));
  res.json(jobs.map(row => ({ ...view(row), applicants: totals.get(String(row._id)) || 0 })));
}

const filters = z.object({
  q: z.string().trim().max(100).default(""),
  location: z.string().trim().max(100).default(""),
  jobType: jobType.optional(), workMode: workMode.optional(),
  saved: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
});
const literal = value => new RegExp(value.replace(/[.*+?^$()|[\]\\]/g, "\\$&"), "i");

async function savedIds(user) {
  return (await User.findById(user).select("+savedJobs")).savedJobs.map(String);
}

export async function list(req, res) {
  const result = filters.safeParse(req.query);
  if (!result.success) return invalid(res, result);
  const { q, location, workMode, jobType, saved, page } = result.data;
  const ids = await savedIds(req.user._id);
  const query = saved === "true" ? { _id: { $in: ids } } : open();
  Object.assign(query, await visible());
  if (workMode) query.workMode = workMode;
  if (jobType) query.jobType = jobType;
  if (location) query.location = literal(location);
  if (q) query.$and = [{ $or: ["title", "company", "skills", "description"].map(key => ({ [key]: literal(q) })) }];
  const [rows, total] = await Promise.all([
    Job.find(query).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 12).limit(12).lean(),
    Job.countDocuments(query),
  ]);
  const applied = await Application.distinct("job", { student: req.user._id, job: { $in: rows.map(row => row._id) } });
  const appliedIds = new Set(applied.map(String));
  res.json({ total, jobs: rows.map(row => ({ ...view(row), saved: ids.includes(String(row._id)),
    applied: appliedIds.has(String(row._id)) })) });
}

export async function details(req, res) {
  const job = await Job.findOne({ _id: req.params.id, ...await visible() }).lean();
  if (!job) return missing(res);
  const ids = await savedIds(req.user._id);
  const applied = await Application.exists({ student: req.user._id, job: job._id });
  res.json({ ...view(job), applied: Boolean(applied), saved: ids.includes(req.params.id) });
}

export async function bookmark(req, res) {
  const saved = req.method === "PUT";
  if (saved && !await Job.exists({ _id: req.params.id, ...open(), ...await visible() })) return missing(res);
  await User.updateOne({ _id: req.user._id }, { [saved ? "$addToSet" : "$pull"]: { savedJobs: req.params.id } });
  res.json({ saved });
}

export async function resumes(req, res) {
  res.json(await Resume.find({ user: req.user._id }).select("originalName fileName createdAt").sort({ createdAt: -1 }));
}

export async function apply(req, res) {
  const input = z.strictObject({ resumeId: z.string().regex(/^[a-f\d]{24}$/i) }).safeParse(req.body);
  if (!input.success) return invalid(res, input);
  const student = req.user._id;
  const resume = await Resume.findOne({ _id: input.data.resumeId, user: student });
  if (!resume) return res.status(404).json({ message: "Select one of your resumes." });
  try {
    await access(resume.filePath);
  } catch {
    return res.status(400).json({ message: "This file is unavailable. Upload a new PDF." });
  }
  if (!await Job.exists({ _id: req.params.id, ...open(), ...await visible() })) {
    return res.status(409).json({ message: "This job is no longer accepting applications." });
  }
  try {
    const application = await Application.create({ student, resume: resume._id, job: req.params.id });
    res.status(201).json({ status: application.status });
  } catch (error) {
    if (error.code !== 11000) throw error;
    res.status(409).json({ message: "You already applied to this job." });
  }
}

export async function mine(req, res) {
  const rows = await Application.find({ student: req.user._id }).sort({ createdAt: -1 })
    .select("-recruiterReadAt").populate({ path: "job", select: "-recruiter", match: await visible() }).populate("resume", "originalName fileName").lean();
  res.json(rows.map(row => ({ ...row, job: row.job && view(row.job) })));
}

export async function applicants(req, res) {
  if (!await Job.exists(owned(req))) return missing(res);
  res.json(await Application.find({ job: req.params.id }).sort({ createdAt: -1 })
    .select("status createdAt student interview revision").populate("student", "fullName email"));
}

export async function download(req, res) {
  if (!await Job.exists(owned(req))) return missing(res);
  const application = await Application.findOne({ _id: req.params.application, job: req.params.id });
  if (!application) return missing(res);
  const resume = await Resume.findOne({ _id: application.resume, user: application.student });
  if (!resume) return missing(res);
  const root = path.resolve("uploads");
  if (path.dirname(path.resolve(resume.filePath)) !== root) return missing(res);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  res.download(path.resolve(resume.filePath), "resume.pdf", error => {
    if (error && !res.headersSent) missing(res);
  });
}
