import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getTotalStudyHours,
  getWeeklyPerformance,
  getStudyStreak,
  getWeakTopics
} from "../controllers/analyticsController.js";

const router = express.Router();

router.get("/total-hours", protect, getTotalStudyHours);
router.get("/weekly", protect, getWeeklyPerformance);
router.get("/streak", protect, getStudyStreak);
router.get("/weak-topics", protect, getWeakTopics);

export default router;