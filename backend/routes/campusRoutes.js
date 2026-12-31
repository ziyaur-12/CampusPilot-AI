import { Router } from "express";
import { z } from "zod";
import Campus from "../models/Campus.js";
import User from "../models/User.js";
import protect, { requireRole } from "../middleware/authMiddleware.js";

const router = Router();
const text = z.string().trim().min(1).max(120);
const branch = text.max(40).toUpperCase();
const cgpa = z.number().min(0).max(10);
const count = z.number().int().min(0).max(100);
const id = z.string().regex(/^[a-f0-9]{24}$/i);
const student = z.strictObject({ name: text, email: z.string().trim().toLowerCase().email().max(254), branch, cgpa, backlogs: count });
const action = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("department"), branch }),
  z.strictObject({ type: z.literal("import"), rows: z.array(student).min(1).max(500) }),
  z.strictObject({ type: z.literal("verify"), member: id, verified: z.boolean() }),
  z.strictObject({ type: z.literal("drive"), title: text, company: text, deadline: z.iso.datetime(),
    branches: z.array(branch).min(1).max(100), min: cgpa, max: count }),
  z.strictObject({ type: z.literal("notice"), text: z.string().trim().min(1).max(1000) }),
  z.strictObject({ type: z.literal("placement"), member: id, drive: id, placed: z.boolean() }),
]);

export function reasons(s, d) {
  return [!s.verified && "Verification pending", !d.branches.includes(s.branch) && "Branch not included",
    s.cgpa < d.min && "CGPA below minimum", s.backlogs > d.max && "Too many backlogs"].filter(Boolean);
}
const invalid = (res, message) => res.status(400).json({ message });
router.use(protect, (req,res,next) => { res.set("Cache-Control","no-store"); next(); });
router.use("/office", requireRole("tpo"), async (req,res,next) => {
  if (!req.user.isVerified) return res.status(403).json({ message: "Waiting for admin approval. Contact your administrator to verify your college." });
  req.office = await Campus.findOneAndUpdate({ officer: req.user._id }, { $setOnInsert: { officer: req.user._id } },
    { upsert: true, returnDocument: "after", timestamps: false });
  next();
});

router.get("/office", (req,res) => {
  const data = req.office.toObject();
  for (const drive of data.drives) drive.eligible = data.roster.filter(s => !reasons(s,drive).length).map(s => s._id);
  res.json({ ...data, college: req.user.college });
});

router.post("/office", async (req,res) => {
  const parsed = action.safeParse(req.body);
  if (!parsed.success) return invalid(res, "Check " + parsed.error.issues[0].path.join(".") + " and retry.");
  const a = parsed.data, office = req.office;
  const member = a.member && office.roster.id(a.member);
  if (a.member && !member) return res.sendStatus(404);
  switch (a.type) {
    case "department":
      if (office.departments.includes(a.branch)) return invalid(res, "Department already exists.");
      office.departments.push(a.branch);
      break;
    case "import": {
      const emails = new Set();
      for (const row of a.rows) {
        if (emails.has(row.email)) return invalid(res, "Duplicate email in import: " + row.email);
        emails.add(row.email);
        if (!office.departments.includes(row.branch)) office.departments.push(row.branch);
        const existing = office.roster.find(s => s.email === row.email);
        if (existing) {
          if (Object.keys(row).some(k => row[k] !== existing[k])) existing.set({ ...row, verified: false });
        } else office.roster.push({ ...row, verified: false });
      }
      if (office.roster.length > 3000) return invalid(res, "Roster limit is 3000 students.");
      break;
    }
    case "verify":
      if (!member.account) return invalid(res, "Wait for the student to request access.");
      member.verified = a.verified;
      break;
    case "drive":
      if (Date.parse(a.deadline) <= Date.now() || !a.branches.every(b => office.departments.includes(b)))
        return invalid(res, "Select existing departments and a future deadline.");
      office.drives.unshift({ ...a, deadline: new Date(a.deadline) });
      break;
    case "notice":
      office.notices.unshift({ text: a.text, at: new Date() });
      office.notices.splice(50);
      break;
    case "placement": {
      const drive = office.drives.id(a.drive);
      if (!drive?.registered.includes(member._id)) return invalid(res, "Registration required.");
      if (a.placed) {
        if (reasons(member, drive).length) return invalid(res, "Check eligibility first.");
        drive.placed.addToSet(member._id);
      } else drive.placed.pull(member._id);
      break;
    }
  }
  await office.save();
  res.sendStatus(204);
});

const studentOnly = requireRole("student");
router.get("/", studentOnly, async (req,res) => {
  const offices = await Campus.find({ "roster.email": req.user.email })
    .populate({ path: "officer", select: "college", match: { role: "tpo", isVerified: true, blocked: false } });
  res.json(offices.filter(o => o.officer).map(o => {
    const s = o.roster.find(row => row.email === req.user.email);
    const linked = s.account?.equals(req.user._id);
    const info = { id: o._id, college: o.officer.college, linked, verified: linked && s.verified };
    if (!info.verified) return info;
    return { ...info, branch: s.branch, notices: o.notices, drives: o.drives.map(d => ({
      id: d._id, company: d.company, title: d.title, deadline: d.deadline, min: d.min, max: d.max,
      branches: d.branches, reasons: reasons(s,d), registered: d.registered.includes(s._id), placed: d.placed.includes(s._id),
    })) };
  }));
});

router.post("/", studentOnly, async (req,res) => {
  const parsed = z.strictObject({ campus: id, drive: id.optional() }).safeParse(req.body);
  if (!parsed.success) return invalid(res, "Invalid campus or drive.");
  const o = await Campus.findOne({ _id: parsed.data.campus, "roster.email": req.user.email });
  if (!o || !await User.exists({ _id: o.officer, role: "tpo", isVerified: true, blocked: false })) return res.sendStatus(404);
  const s = o.roster.find(row => row.email === req.user.email);
  if (!parsed.data.drive) {
    if (s.account) return invalid(res, "Already requested.");
    s.account = req.user._id;
  } else {
    const d = o.drives.id(parsed.data.drive);
    if (!d || !s.account?.equals(req.user._id) || reasons(s,d).length || d.deadline <= new Date())
      return res.status(403).json({ message: "Not eligible or deadline passed." });
    d.registered.addToSet(s._id);
  }
  await o.save();
  res.sendStatus(204);
});

router.use((err,req,res,next) => {
  if (err.name === "VersionError") return res.status(409).json({ message: "Campus data changed. Refresh and try again." });
  res.status(500).json({ message: "Could not process campus data." });
});
export default router;
