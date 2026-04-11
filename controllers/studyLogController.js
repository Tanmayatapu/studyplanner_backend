import StudyLog from "../models/Studylog.js";
import Topic from "../models/Topic.js";

const roundToHalfHour = (value) => Math.round(value * 2) / 2;

const logStudy = async (req, res) => {
  try {
    const { subjectId, topics } = req.body;

    if (!subjectId || !topics || !Array.isArray(topics) || topics.length === 0) {
      return res.status(400).json({ message: "Invalid input data" });
    }

    let totalHours = 0;
    const formattedTopics = [];

    for (const entry of topics) {
      const hours = Number(entry.hours);

      if (!entry.topicId || Number.isNaN(hours) || hours <= 0) {
        return res.status(400).json({ message: "Topic data incomplete" });
      }

      const topic = await Topic.findById(entry.topicId);

      if (!topic) {
        return res.status(404).json({ message: "Topic not found" });
      }

      if (topic.user.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: "Not authorized" });
      }

      totalHours += hours;
      topic.hoursStudied = roundToHalfHour(topic.hoursStudied + hours);
      topic.remainingHours = Math.max(0, roundToHalfHour(topic.estimatedHours - topic.hoursStudied));
      topic.lastStudiedAt = new Date();

      if (entry.completed || topic.remainingHours === 0) {
        topic.isCompleted = true;
        topic.remainingHours = 0;
      } else {
        topic.isCompleted = false;
      }

      await topic.save();

      formattedTopics.push({
        topicId: entry.topicId,
        hoursSpent: hours,
      });
    }

    const log = await StudyLog.create({
      user: req.user._id,
      subject: subjectId,
      topicsStudied: formattedTopics,
      totalHours: roundToHalfHour(totalHours),
    });

    res.status(201).json(log);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error logging study" });
  }
};

export { logStudy };
