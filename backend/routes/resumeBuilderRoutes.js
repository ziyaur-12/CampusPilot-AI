import express from "express";
import protect, { requireRole } from "../middleware/authMiddleware.js";

import {
  suggestText,
  saveResume,
  getResume,
  updateResume,
  deleteResume,
} from "../controllers/resumeBuilderController.js";

const router = express.Router();
router.use(protect, requireRole("student"));

router.post("/suggest", suggestText);
router.route("/").post(saveResume).get(getResume).put(updateResume).delete(deleteResume);

export default router;
