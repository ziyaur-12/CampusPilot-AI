import { z } from "zod";
import Application from "../models/Application.js";
import Job from "../models/Job.js";

const interview = z.strictObject({
  at: z.iso.datetime({ offset: true }).transform(value => new Date(value))
    .refine(value => value > new Date(), "Choose a future interview time."),
  mode: z.enum(["Online", "In person"]),
  location: z.string().trim().min(1).max(500),
  instructions: z.string().trim().max(1000).default(""),
}).refine(value => value.mode !== "Online" ||
  z.url({ protocol: /^https$/ }).safeParse(value.location).success,
  "Use an HTTPS meeting link.");

const change = z.strictObject({
  revision: z.number().int().nonnegative(),
  status: z.enum(["Shortlisted", "Interview", "Selected", "Rejected"]),
  interview: interview.optional(),
}).refine(data => (data.status === "Interview") === Boolean(data.interview),
  "Include scheduling details only for an interview.");

export async function updateStatus(req, res) {
  const job = await Job.exists({ _id: req.params.id, recruiter: req.user._id });
  if (!job) return res.sendStatus(404);
  const result = change.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: result.error.issues[0].message });
  const { status, revision, interview } = result.data;
  const key = { _id: req.params.application, job: job._id };
  const current = await Application.findOne(key).select("status interview revision");
  if (!current) return res.sendStatus(404);
  if (current.revision !== revision) return res.status(409).json({ message: "Application changed. Refresh and retry." });
  if (current.status === status && !interview) return res.status(409).json({ message: "Status is unchanged." });
  let label = status;
  if (interview) {
    const old = current.interview;
    if (old && old.at.getTime() === interview.at.getTime() && old.mode === interview.mode &&
        old.location === interview.location && old.instructions === interview.instructions) {
      return res.status(409).json({ message: "Interview is unchanged." });
    }
    label = old ? "Interview updated" : "Interview scheduled";
  } else if (current.interview?.at > new Date()) {
    label = "Interview cancelled · " + status;
  }
  // The status, schedule and student notification change together, including for pre-Phase 6 rows.
  const updated = await Application.findOneAndUpdate({
    ...key, revision: revision === 0 ? { $in: [0, null] } : revision,
  }, {
    $set: { status, interview: interview || null },
    $inc: { revision: 1 },
    $push: { history: { status, label, at: new Date(), interview } },
  }, { returnDocument: "after", runValidators: true }).select("status interview revision");
  if (!updated) return res.status(409).json({ message: "Application changed. Refresh and retry." });
  res.json(updated);
}

async function scope(user) {
  if (user.role === "student") return { student: user._id };
  return { job: { $in: await Job.distinct("_id", { recruiter: user._id }) } };
}

export async function inbox(req, res) {
  const recruiting = req.user.role === "recruiter";
  const query = Application.find(await scope(req.user))
    .select(recruiting ? "job student createdAt recruiterReadAt interview" : "job history interview")
    .populate("job", "company title");
  if (recruiting) query.populate("student", "fullName");
  const rows = await query.lean();
  const notifications = [];
  const upcoming = [];
  for (const row of rows) {
    if (!row.job) continue;
    const context = { application: row._id, job: row.job._id, title: row.job.title,
      company: row.job.company, candidate: row.student?.fullName };
    if (recruiting) {
      notifications.push({ ...context, id: row._id, at: row.createdAt,
        label: "New application", read: Boolean(row.recruiterReadAt) });
    } else {
      for (const event of row.history || []) {
        notifications.push({ ...context, id: event._id, at: event.at, label: event.label,
          read: Boolean(event.readAt), scheduledAt: event.interview?.at });
      }
    }
    if (row.interview?.at > new Date()) upcoming.push({ ...context, ...row.interview });
  }
  notifications.sort((a, b) => b.at - a.at);
  upcoming.sort((a, b) => a.at - b.at);
  res.set("Cache-Control", "private, no-store").json({ notifications, upcoming });
}

export async function markRead(req, res) {
  const parsed = z.strictObject({ ids: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).min(1).max(500) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Select valid notifications." });
  const ids = { $in: parsed.data.ids };
  const filter = await scope(req.user);
  if (req.user.role === "recruiter") {
    await Application.updateMany({ ...filter, _id: ids, recruiterReadAt: null },
      { $set: { recruiterReadAt: new Date() } }, { timestamps: false });
  } else {
    await Application.updateMany({ ...filter, "history._id": ids },
      { $set: { "history.$[event].readAt": new Date() } },
      { arrayFilters: [{ "event._id": ids, "event.readAt": null }], timestamps: false });
  }
  res.sendStatus(204);
}
