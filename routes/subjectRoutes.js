import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  createSubject,
  getSubjects,
  deleteSubject
} from "../controllers/subjectController.js";

const router = express.Router();

router.post("/", protect, createSubject);
router.get("/", protect, getSubjects);
router.delete("/:id", protect, deleteSubject);

export default router;