import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import subjectRoutes from "./routes/subjectRoutes.js";
import topicRoutes from "./routes/topicRoutes.js";
import studyPlanRoutes from "./routes/studyPlanRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import studyLogRoutes from "./routes/studyLogRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";

dotenv.config();

const startServer = async () => {

  await connectDB();

  const app = express();

  app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials:true
  }
  ));
  app.use(express.json());
  app.use("/api/auth", authRoutes);
  app.use("/api/subjects",subjectRoutes);
  app.use("/api/topics", topicRoutes);
  app.use("/api/study-plan", studyPlanRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/analytics", analyticsRoutes);

app.use("/api/study-log", studyLogRoutes);

  app.get("/", (req, res) => {
    res.send("AI Study Planner API running");
  });

  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

};

startServer();