import mongoose from "mongoose";

const id = mongoose.Schema.Types.ObjectId;
const assignment = new mongoose.Schema({
  recruiter: { type: id, required: true, index: true },
  title: String, role: String, brief: String, tasks: [String], published: Boolean,
}, { timestamps: true });

const attempt = new mongoose.Schema({
  student: { type: id, required: true },
  key: { type: String, required: true },
  recruiter: id, title: String, role: String,
  tasks: [String], repository: String, evidence: [String],
  completedAt: Date, holder: String,
  certificate: { type: String, unique: true, sparse: true },
  score: Number,
  feedback: [{ points: Number, strength: String, improvement: String }],
}, { timestamps: true, optimisticConcurrency: true });
attempt.index({ student: 1, key: 1 }, { unique: true });
attempt.index({ recruiter: 1, completedAt: -1 });
export const Assignment = mongoose.model("Assignment", assignment);
export const Attempt = mongoose.model("SimulationAttempt", attempt);
