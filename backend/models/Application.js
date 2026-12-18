import mongoose from "mongoose";

const reference = ref => ({ type: mongoose.Schema.Types.ObjectId, ref, required: true });
const applicationSchema = new mongoose.Schema({
  job: reference("Job"),
  student: reference("User"),
  resume: reference("Resume"),
  status: { type: String, default: "Applied" },
}, { timestamps: true });

applicationSchema.index({ job: 1, student: 1 }, { unique: true });
applicationSchema.index({ student: 1, createdAt: -1 });
export default mongoose.model("Application", applicationSchema);
