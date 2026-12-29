import mongoose from "mongoose";
const schema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
  problem: String, language: String, score: Number, passed: Number, total: Number,
  day: Number, daily: Boolean,
}, { timestamps: true });
schema.index({ student: 1, createdAt: -1 });
export default mongoose.model("Submission", schema);
