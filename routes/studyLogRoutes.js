import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { logStudy } from "../controllers/studyLogController.js";

const router = express.Router();

router.post("/", protect, logStudy);

export default router;