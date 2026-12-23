import { Router } from "express";
import protect, { requireRole } from "../middleware/authMiddleware.js";
import { history, start, answer, evaluate } from "../controllers/interviewController.js";

const router = Router();
router.use(protect, requireRole("student"));
router.get("/", history);
router.post("/", start);
router.put("/:id/answers", answer);
router.post("/:id/evaluate", evaluate);
router.use((err, req, res, next) => {
  if (err.name === "VersionError") return res.status(409).json({ message: "Interview changed. Reload before continuing." });
  if (err.status === 429) return res.status(429).json({ message: "Groq rate limit reached. Retry later." });
  res.status(500).json({ message: "Could not process the interview." });
});
export default router;
