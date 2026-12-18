import { Router } from "express";
import protect, { requireRole } from "../middleware/authMiddleware.js";
import { getProfile, updateProfile } from "../controllers/recruiterController.js";

const router = Router();
router.use(protect, requireRole("recruiter"));
router.route("/profile").get(getProfile).put(updateProfile);
export default router;
