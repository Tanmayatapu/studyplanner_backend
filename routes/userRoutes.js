import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { updatePreferences } from "../controllers/userController.js";

const router = express.Router();

router.put("/preferences", protect, updatePreferences);

export default router;