import mongoose from "mongoose";
const schema = new mongoose.Schema({
  day: String, feature: String, requests: Number, failures: Number, tokens: Number,
});
schema.index({ day: 1, feature: 1 }, { unique: true });
export default mongoose.model("AiUsage", schema);
