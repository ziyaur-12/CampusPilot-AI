import mongoose from "mongoose";

const plan = new mongoose.Schema({
  goal: String, company: String, weeks: Number, generatedAt: Date,
  strengths: [String], gaps: [String], companyPrep: [String],
  projects: [{ title: String, brief: String }],
  tasks: [{ week: Number, topic: String, exercise: String, done: { type: Boolean, default: false } }],
});

const quiz = new mongoose.Schema({
  topic: String, difficulty: String,
  questions: [{ prompt: String, options: [String], correct: Number, explanation: String }],
  answers: { type: [Number], default: undefined },
  score: Number,
});

const learning = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  chat: [{ question: String, answer: String, at: Date }],
  plans: [plan],
  quiz,
  attempts: [{ _id: false, topic: String, score: Number, at: Date }],
}, { timestamps: true });

export default mongoose.model("Learning", learning);
