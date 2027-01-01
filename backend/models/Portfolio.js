import mongoose from "mongoose";

const schema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  draft: Object,
  live: Object,
  slug: { type: String, unique: true, sparse: true },
  publishedAt: Date,
}, { timestamps: true, optimisticConcurrency: true });

const visit = new mongoose.Schema({
  portfolio: { type: mongoose.Schema.Types.ObjectId, required: true },
  visitor: { type: String, required: true },
});
visit.index({ portfolio: 1, visitor: 1 }, { unique: true });

export const Portfolio = mongoose.model("Portfolio", schema);
export const Visit = mongoose.model("PortfolioVisit", visit);
