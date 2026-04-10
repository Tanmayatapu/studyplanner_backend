import StudyLog from "../models/Studylog.js";
import Topic from "../models/Topic.js";

const logStudy = async (req, res) => {
  try {

    const { subjectId, topics } = req.body;

    // 🔴 Validation
    if (!subjectId || !topics || !Array.isArray(topics) || topics.length === 0) {
      return res.status(400).json({ message: "Invalid input data" });
    }

    let totalHours = 0;
    let formattedTopics = [];

    for (let t of topics) {

      if (!t.topicId || !t.hours) {
        return res.status(400).json({ message: "Topic data incomplete" });
      }

      totalHours += t.hours;

      // 🔴 Fetch topic securely
      const topic = await Topic.findById(t.topicId);

      if (!topic) {
        return res.status(404).json({ message: "Topic not found" });
      }

      if (topic.user.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: "Not authorized" });
      }

      // mark completed
      if (t.completed) {
        topic.isCompleted = true;
        await topic.save();
      }

      // ✅ Match schema properly
      formattedTopics.push({
        topicId: t.topicId,
        hoursSpent: t.hours
      });
    }

    const log = await StudyLog.create({
      user: req.user._id,
      subject: subjectId,
      topicsStudied: formattedTopics,
      totalHours
    });

    res.status(201).json(log);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error logging study" });
  }
};

export { logStudy };