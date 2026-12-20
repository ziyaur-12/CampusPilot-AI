import mongoose from "mongoose";

const reference = ref => ({ type: mongoose.Schema.Types.ObjectId, ref, required: true });
const interview = new mongoose.Schema({
  at: Date, mode: String, location: String, instructions: String,
}, { _id: false });
const applicationSchema = new mongoose.Schema({
  job: reference("Job"),
  student: reference("User"),
  resume: reference("Resume"),
  status: { type: String, default: "Applied", enum: ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"] },
  interview,
  revision: { type: Number, default: 0 },
  recruiterReadAt: Date,
  history: [{ status: String, label: String, at: Date, interview, readAt: Date }],
}, { timestamps: true });

applicationSchema.index({ job: 1, student: 1 }, { unique: true });
applicationSchema.index({ student: 1, createdAt: -1 });
export default mongoose.model("Application", applicationSchema);
