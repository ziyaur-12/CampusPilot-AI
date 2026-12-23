import mongoose from "mongoose";

const jobSchema = new mongoose.Schema({
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  company: { type: String, required: true },
  title: { type: String, required: true },
  location: String,
  workMode: { type: String, enum: ["On-site", "Hybrid", "Remote"] },
  jobType: { type: String, enum: ["Internship", "Full-time"] },
  pay: String,
  skills: [String],
  description: String,
  deadline: Date,
  hidden: { type: Boolean, default: false },
  closed: { type: Boolean, default: false },
}, { timestamps: true });

jobSchema.index({ recruiter: 1, createdAt: -1 });
jobSchema.index({ closed: 1, createdAt: -1 });
export default mongoose.model("Job", jobSchema);
