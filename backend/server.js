import assessments from "./routes/assessmentRoutes.js";
import portfolio from "./routes/portfolioRoutes.js";
import simulations from "./routes/simulationRoutes.js";
import campusRoutes from "./routes/campusRoutes.js";
import codingRoutes from "./routes/codingRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import interviews from "./routes/interviewRoutes.js";
import learningRoutes from "./routes/learningRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import recruiterRoutes from "./routes/recruiterRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import resumeBuilderRoutes from "./routes/resumeBuilderRoutes.js";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";

dotenv.config();


await connectDB();

const app = express();

// Middlewares
app.use(
  cors({
    origin: (process.env.CLIENT_ORIGINS || "http://localhost:5173,http://localhost:5174")
      .split(",").map(origin => origin.trim()),
    credentials: true,
  })
);
app.use("/api/portfolio", express.json({ limit: "256kb" }));
app.use("/api/student/profile", express.json({ limit: "192kb" }));
app.use("/api/resume-builder", express.json({ limit: "512kb" }));
app.use("/api/campus", express.json({ limit: "512kb" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/api/campus", campusRoutes);
app.use("/api/portfolio", portfolio);
app.use("/api/assessments", assessments);
app.use("/api/simulations", simulations);

// Routes
app.use("/api/coding", codingRoutes);
app.use("/api/interviews", interviews);
app.use("/api/learning", learningRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/recruiter", recruiterRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/resume", resumeRoutes);
app.use(
  "/api/resume-builder",
  resumeBuilderRoutes
);

// Test Route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "🚀 CampusPilot AI Backend Running Successfully",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
