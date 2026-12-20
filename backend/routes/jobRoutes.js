import { Router } from "express";
import { isObjectIdOrHexString } from "mongoose";
import protect, { requireRole } from "../middleware/authMiddleware.js";
import { updateStatus, inbox, markRead } from "../controllers/trackingController.js";
import * as jobs from "../controllers/jobController.js";

const router = Router();
const student = requireRole("student");
const recruiter = requireRole("recruiter");
router.use(protect);
for (const key of ["id", "application"]) {
  router.param(key, (req, res, next, value) => {
    if (!isObjectIdOrHexString(value)) return res.status(400).json({ message: "Invalid identifier." });
    next();
  });
}

router.get("/", student, jobs.list);
router.get("/inbox", requireRole("student", "recruiter"), inbox);
router.patch("/inbox/read", requireRole("student", "recruiter"), markRead);
router.patch("/:id/applicants/:application", recruiter, updateStatus);
router.get("/manage", recruiter, jobs.manage);
router.get("/applications", student, jobs.mine);
router.get("/resumes", student, jobs.resumes);
router.post("/", recruiter, jobs.publish);
router.put("/:id", recruiter, jobs.edit);
router.patch("/:id/close", recruiter, jobs.close);
router.get("/:id/applicants", recruiter, jobs.applicants);
router.get("/:id/applicants/:application/resume", recruiter, jobs.download);
router.get("/:id", student, jobs.details);
router.put("/:id/save", student, jobs.bookmark);
router.delete("/:id/save", student, jobs.bookmark);
router.post("/:id/apply", student, jobs.apply);

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  res.status(500).json({ message: "Unable to process the job request." });
});
export default router;
