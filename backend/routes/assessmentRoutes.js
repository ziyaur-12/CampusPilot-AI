import { Router } from "express";
import { z } from "zod";
import protect, { requireRole } from "../middleware/authMiddleware.js";
import { Assessment, Attempt } from "../models/Assessment.js";
import { tracks, paper } from "../utils/aptitudeBank.js";

const router = Router();
const recruiter = requireRole("recruiter");
const id = z.string().regex(/^[0-9a-f]{24}$/);
const config = z.strictObject({
  track: z.enum(tracks.map(t => t.name)),
  size: z.union([z.literal(10), z.literal(20)]),
  negative: z.boolean(),
});
const publish = config.extend({
  title: z.string().trim().min(3).max(80), minutes: z.number().int().min(5).max(60),
});
const start = z.union([config, z.strictObject({ assessment: id })]);
const generate = ({ track, size }) => paper(tracks.find(t => t.name === track), size);
const summary = "title track size minutes negative assessment correct wrong skipped score finishedAt";

function finish(attempt) {
  const { answers, questions, size, negative } = attempt;
  attempt.correct = answers.filter((answer,i) => answer === questions[i].correct).length;
  attempt.skipped = answers.filter(answer => answer === -1).length;
  attempt.wrong = size - attempt.correct - attempt.skipped;
  attempt.score = attempt.correct - (negative ? attempt.wrong * 0.25 : 0);
  attempt.active = false;
  attempt.finishedAt = new Date(Math.min(Date.now(), attempt.expiresAt.getTime()));
}

// Expired tests also count when a student closes the browser before time runs out.
async function expire(filter) {
  const expired = Attempt.find({ ...filter, active: true, expiresAt: { $lte: new Date() } });
  for await (const attempt of expired) {
    finish(attempt);
    try {
      await attempt.save();
    } catch (error) {
      if (error.name !== "VersionError") throw error;
    }
  }
}

function topicStats(attempts) {
  const stats = new Map();
  for (const a of attempts) {
    a.questions.forEach(({ section, topic, correct },i) => {
      const key = section + "/" + topic;
      const row = stats.get(key) || { section, topic, total: 0, hits: 0, skipped: 0 };
      row.total++;
      if (a.answers[i] === correct) row.hits++;
      if (a.answers[i] === -1) row.skipped++;
      stats.set(key,row);
    });
  }
  return [...stats.values()].sort((a,b) => a.hits/a.total - b.hits/b.total || b.total - a.total);
}

function view(attempt) {
  if (!attempt) return null;
  const { _id, title, track, size, negative, answers, flags, current, questions, active,
    expiresAt, assessment, __v, score, correct, wrong, skipped, finishedAt } = attempt;
  return { _id, title, track, size, negative, answers, flags, current, active, assessment,
    expiresAt, revision: __v, serverNow: Date.now(), score, correct, wrong, skipped, finishedAt,
    questions: active ? questions.map(({ section, topic, prompt, choices }) =>
      ({ section, topic, prompt, choices })) : questions };
}

router.use(protect, (req,res,next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/manage", recruiter, async (req,res) => {
  const owner = { recruiter: req.user._id };
  await expire(owner);
  const tests = await Assessment.find(owner).select("-questions").sort({ createdAt: -1 });
  const results = await Attempt.find({ ...owner, active: false }).select(summary + " student")
    .populate("student","fullName").sort({ finishedAt: -1 });
  res.json({ tracks, tests, results });
});

router.post("/manage", recruiter, async (req,res) => {
  const parsed = publish.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Check the test title, time and question settings." });
  const test = await Assessment.create({ ...parsed.data, recruiter: req.user._id, questions: generate(parsed.data) });
  res.json({ _id: test._id });
});

router.patch("/manage/:id", recruiter, async (req,res) => {
  const test = id.safeParse(req.params.id).success && await Assessment.findOneAndUpdate(
    { _id: req.params.id, recruiter: req.user._id }, { open: false });
  if (!test) return res.status(404).json({ message: "Assessment not found." });
  res.json({ open: false });
});

router.use(requireRole("student"));
router.get("/", async (req,res) => {
  const student = req.user._id;
  await expire({ student });
  const taken = await Attempt.distinct("assessment", { student });
  const available = await Assessment.find({ open: true, _id: { $nin: taken } })
    .select("-questions").populate("recruiter", "fullName").sort({ createdAt: -1 });
  const active = await Attempt.findOne({ student, active: true });
  const recent = await Attempt.find({ student, active: false })
    .select(summary + " answers questions.section questions.topic questions.correct")
    .sort({ finishedAt: -1 }).limit(30).lean();
  const history = recent.map(({ answers, questions, ...item }) => item);
  res.json({ tracks, active: view(active), available, history, topics: topicStats(recent) });
});

router.post("/start", async (req,res) => {
  const parsed = start.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Choose a valid practice set." });
  const student = req.user._id;
  await Attempt.init();
  await expire({ student });
  const { assessment, track, size } = parsed.data;
  let settings;
  if (assessment) {
    const test = await Assessment.findOne({ _id: assessment, open: true })
      .select("track size title minutes negative recruiter questions").lean();
    if (!test) return res.status(404).json({ message: "This assessment is no longer open." });
    delete test._id;
    settings = { ...test, assessment };
  } else {
    settings = { ...parsed.data, title: track + " practice", minutes: size * 1.2, questions: generate(parsed.data) };
  }
  const attempt = await Attempt.create({
    ...settings, student, expiresAt: new Date(Date.now() + settings.minutes * 60000),
    answers: Array(settings.size).fill(-1), flags: Array(settings.size).fill(false),
  });
  res.json(view(attempt));
});

router.route("/:id").all(async (req,res,next) => {
  const attempt = id.safeParse(req.params.id).success &&
    await Attempt.findOne({ _id: req.params.id, student: req.user._id });
  if (!attempt) return res.status(404).json({ message: "Attempt not found." });
  if (attempt.active && attempt.expiresAt <= new Date()) {
    finish(attempt);
    await attempt.save();
  }
  if (!attempt.active || req.method === "GET") return res.json(view(attempt));
  req.attempt = attempt;
  next();
}).put(async (req,res) => {
  const a = req.attempt;
  const parsed = z.strictObject({
    answers: z.array(z.number().int().min(-1).max(3)).length(a.size),
    flags: z.array(z.boolean()).length(a.size),
    current: z.number().int().min(0).max(a.size-1),
    revision: z.number().int(), submit: z.boolean(),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid attempt data." });
  const { answers, flags, current, revision, submit } = parsed.data;
  if (revision !== a.__v) return res.status(409).json({ message: "Test changed in another tab. Reload to continue." });
  Object.assign(a, { answers, flags, current });
  if (submit) finish(a);
  await a.save();
  res.json(view(a));
});

router.use((error,req,res,next) => {
  if (error.code === 11000 || error.name === "VersionError") {
    return res.status(409).json({ message: "Test already started or updated. Reload to see your latest attempt." });
  }
  next(error);
});

export default router;
