import Topic from "../models/Topic.js";

const createTopic = async (req, res) => {
  try {
    const { name, subject, difficulty, estimatedHours } = req.body;
    const normalizedHours = Number(estimatedHours);

    const topic = await Topic.create({
      name,
      subject,
      difficulty,
      estimatedHours: normalizedHours,
      remainingHours: normalizedHours,
      user: req.user._id,
    });

    res.status(201).json(topic);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error creating topic" });
  }
};

const getTopicsBySubject = async (req, res) => {
  try {
    const topics = await Topic.find({
      subject: req.params.subjectId,
      user: req.user._id,
    }).sort({ isCompleted: 1, createdAt: 1 });

    res.json(topics);
  } catch (error) {
    res.status(500).json({ message: "Error fetching topics" });
  }
};

const deleteTopic = async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.id);

    if (!topic) {
      return res.status(404).json({ message: "Topic not found" });
    }

    if (topic.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized" });
    }

    await topic.deleteOne();

    res.json({ message: "Topic removed" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting topic" });
  }
};

const markTopicComplete = async (req, res) => {
  try {
    const topic = await Topic.findById(req.params.id);

    if (!topic) {
      return res.status(404).json({ message: "Topic not found" });
    }

    if (topic.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized" });
    }

    topic.isCompleted = true;
    topic.remainingHours = 0;
    topic.hoursStudied = Math.max(topic.hoursStudied, topic.estimatedHours);
    topic.lastStudiedAt = new Date();

    await topic.save();

    res.json({ message: "Topic marked complete" });
  } catch (error) {
    res.status(500).json({ message: "Error updating topic" });
  }
};

export { createTopic, getTopicsBySubject, deleteTopic, markTopicComplete };
