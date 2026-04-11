import Subject from "../models/Subject.js";
import Topic from "../models/Topic.js";
import { buildPlan, getMissedDays } from "../utils/adaptivePlanner.js";

async function loadPlanningData(userId, subjectId = null) {
  const subjectQuery = {
    user: userId,
    examDate: { $gte: new Date() },
  };

  if (subjectId) {
    subjectQuery._id = subjectId;
  }

  const subjects = await Subject.find(subjectQuery).sort({ examDate: 1, createdAt: 1 });

  if (!subjects.length) {
    return { subjects: [], topics: [] };
  }

  const subjectIds = subjects.map((subject) => subject._id);
  const topics = await Topic.find({
    user: userId,
    subject: { $in: subjectIds },
    isCompleted: false,
  }).sort({ createdAt: 1 });

  return { subjects, topics };
}

async function generatePlanResponse(req, res, subjectId = null) {
  try {
    const { subjects, topics } = await loadPlanningData(req.user._id, subjectId);

    if (subjectId && subjects.length === 0) {
      return res.status(404).json({ message: "Subject not found" });
    }

    if (!subjects.length || !topics.length) {
      return res.json({
        subject: subjectId ? null : "All Subjects",
        totalDays: 0,
        dailyHours: req.user.studyPreferences?.dailyStudyHours || 3,
        plan: [],
        needsAttention: false,
        message: "No pending topics to schedule",
      });
    }

    const missedDays = await getMissedDays(req.user._id);
    const dailyHours = req.user.studyPreferences?.dailyStudyHours || 3;
    const result = buildPlan({
      subjects,
      topics,
      dailyHours,
      missedDays,
      subjectId,
    });

    return res.json({
      subject: subjectId ? subjects[0]?.name : "All Subjects",
      subjects: result.subjects,
      totalDays: result.totalDays,
      dailyHours,
      missedDays,
      needsAttention: result.needsAttention,
      plan: result.plan,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error generating study plan" });
  }
}

const generateStudyPlan = async (req, res) => generatePlanResponse(req, res, req.params.subjectId);

const generateMasterPlan = async (req, res) => generatePlanResponse(req, res);

const getTodayPlan = async (req, res) => {
  try {
    const { subjects, topics } = await loadPlanningData(req.user._id, req.params.subjectId);

    if (req.params.subjectId && subjects.length === 0) {
      return res.status(404).json({ message: "Subject not found" });
    }

    if (!subjects.length || !topics.length) {
      return res.json({ message: "No topics left", topics: [] });
    }

    const missedDays = await getMissedDays(req.user._id);
    const dailyHours = req.user.studyPreferences?.dailyStudyHours || 3;
    const result = buildPlan({
      subjects,
      topics,
      dailyHours,
      missedDays,
      subjectId: req.params.subjectId,
    });

    if (!result.today) {
      return res.json({ message: "No topics scheduled for today", topics: [] });
    }

    return res.json({
      day: result.today.day,
      date: result.today.date,
      totalHours: result.today.topics.reduce((sum, topic) => sum + topic.hours, 0),
      topics: result.today.topics,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Error getting today plan" });
  }
};

const getTodayMasterPlan = async (req, res) => {
  req.params.subjectId = undefined;
  return getTodayPlan(req, res);
};

const getSubjectProgress = async (req, res) => {
  try {
    const { subjectId } = req.params;

    const topics = await Topic.find({
      subject: subjectId,
      user: req.user._id,
    });

    const total = topics.length;
    const completed = topics.filter((topic) => topic.isCompleted).length;
    const hoursEstimated = topics.reduce((sum, topic) => sum + topic.estimatedHours, 0);
    const hoursStudied = topics.reduce((sum, topic) => sum + (topic.hoursStudied || 0), 0);
    const hoursRemaining = topics.reduce((sum, topic) => sum + (topic.remainingHours || 0), 0);
    const progress = total === 0 ? 0 : (completed / total) * 100;

    res.json({
      totalTopics: total,
      completedTopics: completed,
      progress: Math.round(progress),
      hoursEstimated,
      hoursStudied,
      hoursRemaining,
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching progress" });
  }
};

export {
  generateMasterPlan,
  generateStudyPlan,
  getSubjectProgress,
  getTodayMasterPlan,
  getTodayPlan,
};
