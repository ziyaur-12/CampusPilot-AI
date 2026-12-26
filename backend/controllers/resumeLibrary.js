import mongoose from "mongoose";
import { z } from "zod";
import ResumeBuilder from "../models/ResumeBuilder.js";
import { fields } from "./resumeBuilderController.js";

const snapshot = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, required: true },
  label: { type: String, required: true },
  data: { type: Object, required: true },
}, { timestamps: true });
snapshot.index({ user: 1, createdAt: -1 });
const Version = mongoose.model("ResumeVersion", snapshot);
const name = z.string().trim().min(1).max(80);

export async function library(req, res) {
  const user = req.user._id;
  const [drafts, versions] = await Promise.all([
    ResumeBuilder.find({ user }).sort({ updatedAt: -1 }).select("label updatedAt"),
    Version.find({ user }).sort({ createdAt: -1 }).select("label createdAt"),
  ]);
  res.json({ drafts, versions });
}

export async function storeCopy(req, res) {
  const input = z.strictObject({ label: name, data: fields, version: z.boolean() }).safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: "Check the name and resume fields." });
  const { label, data, version } = input.data;
  const user = req.user._id;
  const row = version ? await Version.create({ user, label, data }) :
    await ResumeBuilder.create({ user, label, ...data });
  res.status(201).json({ id: row._id });
}

export async function version(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.sendStatus(400);
  const query = { user: req.user._id, _id: req.params.id };
  if (req.method === "DELETE") {
    const collection = req.query.draft === "1" ? ResumeBuilder : Version;
    await collection.deleteOne(query);
    return res.sendStatus(204);
  }
  const row = await Version.findOne(query);
  if (!row) return res.sendStatus(404);
  res.json({ data: row.data });
}
