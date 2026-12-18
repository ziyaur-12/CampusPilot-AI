import express from "express";
import protect, { requireRole } from "../middleware/authMiddleware.js";

import {
  saveResume,
  getResume,
  updateResume,
  deleteResume,
} from "../controllers/resumeBuilderController.js";

const router = express.Router();
router.use(protect, requireRole("student"));

/*
====================================
Create Resume
====================================
*/
router.post(
  "/",
  saveResume
);

/*
====================================
Get Resume
====================================
*/
router.get(
  "/",
  getResume
);

/*
====================================
Update Resume
====================================
*/
router.put(
  "/",
  updateResume
);

/*
====================================
Delete Resume
====================================
*/
router.delete(
  "/",
  deleteResume
);

export default router;