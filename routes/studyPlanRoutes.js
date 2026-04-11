import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  generateMasterPlan,
  generateStudyPlan,
  getSubjectProgress,
  getTodayMasterPlan,
  getTodayPlan,
} from "../controllers/studyPlanController.js";

const router = express.Router();

router.get("/today", protect, getTodayMasterPlan);
router.get("/today/:subjectId", protect, getTodayPlan);
router.get("/progress/:subjectId", protect, getSubjectProgress);
router.get("/", protect, generateMasterPlan);
router.get("/:subjectId", protect, generateStudyPlan);

export default router;
