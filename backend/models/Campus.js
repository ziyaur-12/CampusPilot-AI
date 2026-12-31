import mongoose from "mongoose";

const id = mongoose.Schema.Types.ObjectId;
const schema = new mongoose.Schema({
  officer: { type: id, required: true, unique: true, ref: "User" },
  departments: [String],
  roster: [{ name: String, email: String, branch: String, cgpa: Number, backlogs: Number,
    account: { type: id, ref: "User" }, verified: Boolean }],
  drives: [{ company: String, title: String, deadline: Date, branches: [String], min: Number, max: Number,
    registered: [id], placed: [id] }],
  notices: [{ text: String, at: Date }],
}, { timestamps: true, optimisticConcurrency: true });
schema.index({ "roster.email": 1 });
export default mongoose.model("Campus", schema);
