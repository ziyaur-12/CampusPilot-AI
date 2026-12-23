import { Router } from "express";
import protect, { requireRole } from "../middleware/authMiddleware.js";
import * as admin from "../controllers/adminController.js";

const router = Router();
router.use(protect, requireRole("admin"), (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
router.get("/overview", admin.overview);
router.get("/users", admin.users);
router.get("/jobs", admin.jobs);
router.patch("/users/:id", admin.updateUser);
router.patch("/jobs/:id", admin.moderate);
router.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(500).json({ message: "Unable to complete admin request." });
});
export default router;
