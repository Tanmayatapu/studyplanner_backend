import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { generateStudyPlan, getSubjectProgress, getTodayPlan } from "../controllers/studyPlanController.js";

const router = express.Router();

router.get("/:subjectId", protect, generateStudyPlan);
router.get("/today/:subjectId", protect, getTodayPlan);
router.get("/progress/:subjectId", protect, getSubjectProgress);

export default router;