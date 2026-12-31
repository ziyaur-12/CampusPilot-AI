import { z } from "zod";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import AiUsage from "../models/AiUsage.js";

const id = z.string().regex(/^[a-f\d]{24}$/i);
const invalid = res => res.status(400).json({ message: "Invalid admin request." });
const stale = res => res.status(409).json({ message: "Record changed or unavailable. Refresh and review again." });

export async function overview(req, res) {
  const [students, recruiters, blocked, verified, companies, listings, hidden, applications, usage] = await Promise.all([
    User.countDocuments({ role: "student" }), User.countDocuments({ role: "recruiter" }),
    User.countDocuments({ blocked: true }), User.countDocuments({ role: "recruiter", isVerified: true }),
    User.countDocuments({ role: "recruiter", companyVerified: true }),
    Job.countDocuments(), Job.countDocuments({ hidden: true }),
    Application.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    AiUsage.aggregate([
      { $match: { day: { $gte: new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10) } } },
      { $group: { _id: "$feature", requests: { $sum: "$requests" }, failures: { $sum: "$failures" }, tokens: { $sum: "$tokens" } } },
      { $sort: { requests: -1 } },
    ]),
  ]);
  res.json({ students, recruiters, blocked, verified, companies, listings, hidden, applications, usage });
}

const query = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  q: z.string().trim().max(100).default(""),
  role: z.enum(["student", "recruiter", "tpo"]).default("student"),
  filter: z.enum(["all", "blocked", "pending", "hidden"]).default("all"),
});

async function list(req, res, isJob) {
  const params = query.safeParse(req.query);
  if (!params.success) return invalid(res);
  const { page, q, role, filter } = params.data;
  const model = isJob ? Job : User;
  const match = isJob ? {} : { role };
  if (q) {
    const term = new RegExp(q.replace(/[.*+?^$()|[\]\\]/g, "\\$&"), "i");
    const keys = isJob ? ["title", "company"] : ["email", "fullName", "recruiter.company", "college"];
    match.$or = keys.map(key => ({ [key]: term }));
  }
  if (isJob && filter === "hidden") match.hidden = true;
  if (!isJob && filter === "blocked") match.blocked = true;
  if (!isJob && filter === "pending") {
    if (role === "tpo") match.isVerified = { $ne: true };
    else match.$and = [{ $or: [{ isVerified: { $ne: true } }, { companyVerified: { $ne: true } }] }];
  }
  const rows = model.find(match).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 15).limit(15);
  if (isJob) rows.populate("recruiter", "fullName email blocked");
  else rows.select("fullName email role college blocked isVerified companyVerified createdAt updatedAt" +
    (role === "recruiter" ? " +recruiter" : ""));
  const [items, total] = await Promise.all([rows.lean(), model.countDocuments(match)]);
  res.json({ items, total });
}

export const users = (req, res) => list(req, res, false);
export const jobs = (req, res) => list(req, res, true);

const action = z.strictObject({
  field: z.enum(["blocked", "isVerified", "companyVerified"]),
  value: z.boolean(), updatedAt: z.iso.datetime(),
});

export async function updateUser(req, res) {
  const result = action.safeParse(req.body);
  if (!id.safeParse(req.params.id).success || !result.success) return invalid(res);
  const { field, value, updatedAt } = result.data;
  const match = { _id: req.params.id, updatedAt, role: field === "blocked" ? { $in: ["student", "recruiter", "tpo"] } : field === "isVerified" ? { $in: ["recruiter", "tpo"] } : "recruiter" };
  if (value && field === "companyVerified") {
    match["recruiter.company"] = { $type: "string", $ne: "" };
    match["recruiter.website"] = { $type: "string", $ne: "" };
  }
  const change = { $set: { [field]: value } };
  if (field === "blocked" && value) change.$inc = { sessionVersion: 1 };
  const resultRow = await User.updateOne(match, change);
  if (!resultRow.matchedCount) return stale(res);
  res.sendStatus(204);
}

export async function moderate(req, res) {
  const result = z.strictObject({ hidden: z.boolean(), updatedAt: z.iso.datetime() }).safeParse(req.body);
  if (!id.safeParse(req.params.id).success || !result.success) return invalid(res);
  const { hidden, updatedAt } = result.data;
  const row = await Job.updateOne({ _id: req.params.id, updatedAt }, { $set: { hidden } });
  if (!row.matchedCount) return stale(res);
  res.sendStatus(204);
}
