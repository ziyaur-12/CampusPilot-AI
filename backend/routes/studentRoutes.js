import { companyPrep } from "../controllers/companyPrep.js";
import { Router } from "express";
import protect, { requireRole } from "../middleware/authMiddleware.js";
import { getProfile, saveProfile, getDashboard } from "../controllers/studentController.js";

const router = Router();
router.use(protect, requireRole("student"));
router.get("/profile", getProfile);
router.put("/profile", saveProfile);
router.get("/companies", companyPrep);
router.get("/dashboard", getDashboard);
export default router;
