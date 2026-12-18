import { readFile, unlink } from "node:fs/promises";
import express from "express";
import upload from "../middleware/uploadMiddleware.js";
import Resume from "../models/Resume.js";
import protect, { requireRole } from "../middleware/authMiddleware.js";

import {
  analyzeResume,
  matchResume,
} from "../controllers/resumeController.js";

const router = express.Router();
router.use(protect, requireRole("student"));

/*
=========================================
Upload Resume
=========================================
*/
router.post(
  "/upload",
  upload.single("resume"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload a PDF",
        });
      }

      const bytes = await readFile(req.file.path);
      if (!bytes.subarray(0, 5).equals(Buffer.from("%PDF-")) || !bytes.includes("%%EOF")) {
        await unlink(req.file.path);
        return res.status(400).json({ message: "Choose a valid PDF." });
      }
      const resume = await Resume.create({
        originalName: req.file.originalname.slice(0, 200),
        user: req.user._id,
        fileName: req.file.filename,
        filePath: req.file.path,
      });

      res.status(201).json({
        success: true,
        message: "Resume Uploaded Successfully 🚀",
        resume,
      });
    } catch (error) {
      console.error(error.name);

      res.status(500).json({
        success: false,
        message: "Resume upload failed",
      });
    }
  }
);

/*
=========================================
Analyze Resume
=========================================
*/
router.post(
  "/analyze",
  analyzeResume
);

/*
=========================================
Match Resume With Job Description
=========================================
*/
router.post(
  "/match",
  matchResume
);

export default router;