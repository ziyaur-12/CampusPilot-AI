import { Router } from "express";
import protect, { requireRole } from "../middleware/authMiddleware.js";
import * as learning from "../controllers/learningController.js";

const router = Router();
router.use(protect, requireRole("student"));
router.get("/", learning.load);
router.post("/chat", learning.chat);
router.delete("/chat", learning.clearChat);
router.post("/plans", learning.generatePlan);
router.patch("/tasks/:id", learning.markTask);
router.post("/quiz", learning.generateQuiz);
router.post("/quiz/:id/submit", learning.submitQuiz);
router.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status === 429) return res.status(429).json({ message: "Groq rate limit reached. Please retry later." });
  res.status(500).json({ message: "Could not complete this request. Please try again." });
});
export default router;
