import { createTopic, deleteTopic, getTopicsBySubject,markTopicComplete } from "../controllers/topicController.js";
import { protect } from "../middleware/authMiddleware.js";
import express from "express";

const router = express.Router();
router.post("/",protect,createTopic);
router.get("/subject/:subjectId",protect,getTopicsBySubject);
router.delete("/:id",protect,deleteTopic);
router.patch("/:id/complete", protect, markTopicComplete);

export default router;