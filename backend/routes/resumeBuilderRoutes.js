import { library, storeCopy, version } from "../controllers/resumeLibrary.js";
import { exportLatex } from "../utils/resumeLatex.js";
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

router.post("/latex", exportLatex);
router.route("/library").get(library).post(storeCopy);
router.route("/library/:id").get(version).delete(version);
router.post("/suggest", suggestText);
router.route("/").post(saveResume).get(getResume).put(updateResume).delete(deleteResume);

export default router;
