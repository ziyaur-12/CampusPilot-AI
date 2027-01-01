import mongoose from "mongoose";

const id = mongoose.Schema.Types.ObjectId;
const paper = {
  title: String, track: String, size: Number, negative: Boolean, minutes: Number,
  recruiter: { type: id, ref: "User" },
  questions: [{ _id: false, section: String, topic: String, prompt: String,
    choices: [String], correct: Number, explanation: String }],
};
const assessment = new mongoose.Schema({
  ...paper, open: { type: Boolean, default: true },
}, { timestamps: true });
assessment.index({ recruiter: 1, createdAt: -1 });

const attempt = new mongoose.Schema({
  ...paper, assessment: id,
  student: { type: id, ref: "User", required: true },
  active: { type: Boolean, default: true }, expiresAt: Date, finishedAt: Date,
  answers: [Number], flags: [Boolean], current: { type: Number, default: 0 },
  correct: Number, wrong: Number, skipped: Number, score: Number,
}, { timestamps: true, optimisticConcurrency: true });
attempt.index({ student: 1 }, { unique: true, partialFilterExpression: { active: true } });
attempt.index({ assessment: 1, student: 1 }, { unique: true, partialFilterExpression: { assessment: { $exists: true } } });
attempt.index({ student: 1, finishedAt: -1 });
attempt.index({ recruiter: 1, finishedAt: -1 });

export const Assessment = mongoose.model("Assessment", assessment);
export const Attempt = mongoose.model("AssessmentAttempt", attempt);
