import StudyLog from "../models/Studylog.js";

const getTotalStudyHours = async (req, res) => {
  try {

    const result = await StudyLog.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: null,
          totalHours: { $sum: "$totalHours" }
        }
      }
    ]);

    res.json({
      totalHours: result[0]?.totalHours || 0
    });

  } catch (error) {
    res.status(500).json({ message: "Error fetching total hours" });
  }
};

const getWeeklyPerformance = async (req, res) => {
  try {

    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);

    const logs = await StudyLog.find({
      user: req.user._id,
      date: { $gte: last7Days }
    });

    const total = logs.reduce((acc, log) => acc + log.totalHours, 0);

    res.json({
      weeklyHours: total,
      daysTracked: logs.length
    });

  } catch (error) {
    res.status(500).json({ message: "Error fetching weekly performance" });
  }
};

const getStudyStreak = async (req, res) => {
  try {

    const logs = await StudyLog.find({ user: req.user._id })
      .sort({ date: -1 });

    let streak = 0;
    let today = new Date();

    for (let log of logs) {

      const logDate = new Date(log.date);

      const diff = Math.floor(
        (today - logDate) / (1000 * 60 * 60 * 24)
      );

      if (diff === streak) {
        streak++;
      } else {
        break;
      }
    }

    res.json({ streak });

  } catch (error) {
    res.status(500).json({ message: "Error calculating streak" });
  }
};

import Topic from "../models/Topic.js";

const getWeakTopics = async (req, res) => {
  try {

    const logs = await StudyLog.find({ user: req.user._id });

    let topicMap = {};

    logs.forEach(log => {
      log.topicsStudied.forEach(t => {
        if (!topicMap[t.topicId]) {
          topicMap[t.topicId] = 0;
        }
        topicMap[t.topicId] += t.hoursSpent;
      });
    });

    const topics = await Topic.find({ user: req.user._id });

    let weakTopics = [];

    topics.forEach(topic => {
      const studied = topicMap[topic._id] || 0;

      if (studied < topic.estimatedHours) {
        weakTopics.push({
          name: topic.name,
          estimated: topic.estimatedHours,
          studied
        });
      }
    });

    res.json({ weakTopics });

  } catch (error) {
    res.status(500).json({ message: "Error fetching weak topics" });
  }
};

export { getTotalStudyHours,getWeeklyPerformance,getStudyStreak,getWeakTopics };