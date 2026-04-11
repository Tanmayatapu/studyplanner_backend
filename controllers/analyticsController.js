import StudyLog from "../models/Studylog.js";
import Topic from "../models/Topic.js";
import { dateKey, startOfDay } from "../utils/adaptivePlanner.js";

const getTotalStudyHours = async (req, res) => {
  try {
    const result = await StudyLog.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: null,
          totalHours: { $sum: "$totalHours" },
        },
      },
    ]);

    res.json({
      totalHours: result[0]?.totalHours || 0,
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching total hours" });
  }
};

const getWeeklyPerformance = async (req, res) => {
  try {
    const last7Days = startOfDay(new Date());
    last7Days.setDate(last7Days.getDate() - 6);

    const logs = await StudyLog.find({
      user: req.user._id,
      date: { $gte: last7Days },
    }).sort({ date: 1 });

    const dayMap = new Map();

    logs.forEach((log) => {
      const key = dateKey(log.date);
      const current = dayMap.get(key) || 0;
      dayMap.set(key, current + log.totalHours);
    });

    const weeklyBreakdown = Array.from({ length: 7 }, (_, index) => {
      const currentDate = new Date(last7Days);
      currentDate.setDate(currentDate.getDate() + index);
      const key = dateKey(currentDate);
      return {
        day: currentDate.toLocaleDateString("en-US", { weekday: "short" }),
        hours: Number((dayMap.get(key) || 0).toFixed(1)),
      };
    });

    const total = weeklyBreakdown.reduce((sum, entry) => sum + entry.hours, 0);

    res.json({
      weeklyHours: Number(total.toFixed(1)),
      daysTracked: Array.from(dayMap.keys()).length,
      weeklyBreakdown,
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching weekly performance" });
  }
};

const getStudyStreak = async (req, res) => {
  try {
    const logs = await StudyLog.find({ user: req.user._id }).sort({ date: -1 });
    const uniqueDates = [...new Set(logs.map((log) => dateKey(log.date)))];

    if (!uniqueDates.length) {
      return res.json({ streak: 0 });
    }

    let streak = 0;
    let cursor = startOfDay(new Date());
    const firstLogDate = uniqueDates[0];
    const todayKey = dateKey(cursor);

    if (firstLogDate !== todayKey) {
      cursor.setDate(cursor.getDate() - 1);
    }

    while (uniqueDates.includes(dateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    res.json({ streak });
  } catch (error) {
    res.status(500).json({ message: "Error calculating streak" });
  }
};

const getWeakTopics = async (req, res) => {
  try {
    const topics = await Topic.find({ user: req.user._id }).sort({ remainingHours: -1, difficulty: -1 });

    const weakTopics = topics
      .filter((topic) => !topic.isCompleted)
      .map((topic) => ({
        name: topic.name,
        estimated: topic.estimatedHours,
        studied: Number((topic.hoursStudied || 0).toFixed(1)),
        remaining: Number((topic.remainingHours || 0).toFixed(1)),
        difficulty: topic.difficulty,
      }))
      .slice(0, 6);

    res.json({ weakTopics });
  } catch (error) {
    res.status(500).json({ message: "Error fetching weak topics" });
  }
};

export { getTotalStudyHours, getWeeklyPerformance, getStudyStreak, getWeakTopics };
