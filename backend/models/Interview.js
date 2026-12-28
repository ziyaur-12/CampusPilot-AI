import mongoose from "mongoose";

const schema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
  role: String, company: String, difficulty: String, type: String,
  questions: [String], answers: [String], completedAt: Date, score: Number,
  feedback: [{ points: Number, advice: String, rewrite: String }],
  strengths: [String], weaknesses: [String], nextSteps: [String],
}, { timestamps: true, optimisticConcurrency: true });
schema.index({ student: 1, createdAt: -1 });
export default mongoose.model("Interview", schema);
