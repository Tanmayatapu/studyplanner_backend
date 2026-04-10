import Topic from "../models/Topic.js";
import Subject from "../models/Subject.js";
import { getMissedDays } from "../utils/adaptivePlanner.js";


// Priority calculation (difficulty + urgency)
const calculatePriority = (topic, examDate) => {
  const difficultyWeight = {
    easy: 1,
    medium: 2,
    hard: 3
  };

  const today = new Date();
  const daysLeft = Math.ceil((examDate - today) / (1000 * 60 * 60 * 24));

  const urgency = daysLeft <= 5 ? 3 : daysLeft <= 10 ? 2 : 1;

  return difficultyWeight[topic.difficulty] + urgency;
};

const getRevisionGap = (difficulty) => {
  if (difficulty === "hard") return 1;
  if (difficulty === "medium") return 2;
  return 3;
};

const generateStudyPlan = async (req, res) => {
  try {

    const { subjectId } = req.params;
    const missedDays = await getMissedDays(req.user._id);
    // Get subject
    const subject = await Subject.findById(subjectId);

    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    // Get topics
    const topics = await Topic.find({
      subject: subjectId,
      user: req.user._id,
      isCompleted: false
    });
    if (topics.length === 0) {
      return res.json({ message: "No topics to schedule" });
    }

    const examDate = new Date(subject.examDate);

    // Assign priority
   topics.forEach(topic => {
  topic.priorityScore = calculatePriority(topic, examDate);
  topic.priorityScore += missedDays;
});

    // Sort by priority
    topics.sort((a, b) => b.priorityScore - a.priorityScore);

    // Total days
    const today = new Date();
    const totalDays = Math.ceil((examDate - today) / (1000 * 60 * 60 * 24));

    if (totalDays <= 0) {
      return res.status(400).json({ message: "Exam date must be in future" });
    }

    // Get user study hours safely
    const dailyHours = req.user.studyPreferences?.dailyStudyHours || 3;

    let plan = [];
    let day = 1;
    let currentDayHours = 0;
    let currentDayTopics = [];

    // MAIN LOGIC (with topic splitting)
    for (let topic of topics) {

      let remainingHours = topic.estimatedHours;

      while (remainingHours > 0) {

        if (currentDayHours === dailyHours) {
          plan.push({ day, topics: currentDayTopics });

          day++;
          currentDayHours = 0;
          currentDayTopics = [];
        }

        const available = dailyHours - currentDayHours;
        const hoursToAdd = Math.min(available, remainingHours);

        currentDayTopics.push({
          name: topic.name,
          hours: hoursToAdd
        });

        currentDayHours += hoursToAdd;
        remainingHours -= hoursToAdd;
      }
    }

    // Push last day
    if (currentDayTopics.length > 0) {
      plan.push({ day, topics: currentDayTopics });
    }

    // REVISION LOGIC (after 2 days)
    let revisionPlan = [];

    plan.forEach(p => {
  p.topics.forEach(t => {

    // find original topic to get difficulty
    const originalTopic = topics.find(tp => tp.name === t.name);

    const gap = getRevisionGap(originalTopic?.difficulty || "medium");

    revisionPlan.push({
      day: p.day + gap,
      topic: t.name,
      hours: Math.ceil(t.hours / 2)
    });

  });
});

    // Merge revision into plan
    revisionPlan.forEach(r => {
      let existing = plan.find(p => p.day === r.day);

      if (existing) {
        existing.topics.push({
          name: `Revision: ${r.topic}`,
          hours: r.hours
        });
      } else {
        plan.push({
          day: r.day,
          topics: [{
            name: `Revision: ${r.topic}`,
            hours: r.hours
          }]
        });
      }
    });

    // Sort plan by day
    plan.sort((a, b) => a.day - b.day);

    res.json({
      subject: subject.name,
      totalDays,
      dailyHours,
      plan
    });

  } catch (error) {

    console.error(error);
    res.status(500).json({ message: "Error generating study plan" });

  }
};

const getTodayPlan = async (req, res) => {
  try {

    const { subjectId } = req.params;

    // reuse your existing logic
    const subject = await Subject.findById(subjectId);

    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    if (subject.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized" });
    }

    // Get topics
    const topics = await Topic.find({
      subject: subjectId,
      user: req.user._id,
      isCompleted: false
    });

    if (topics.length === 0) {
      return res.json({ message: "No topics left" });
    }

    // Use SAME planner logic (don’t duplicate blindly later — we’ll refactor)
    const examDate = new Date(subject.examDate);

    topics.forEach(topic => {
      topic.priorityScore = calculatePriority(topic, examDate);
    });

    topics.sort((a, b) => b.priorityScore - a.priorityScore);

    const dailyHours = req.user.studyPreferences?.dailyStudyHours || 3;

    let currentHours = 0;
    let todayTopics = [];

    for (let topic of topics) {

      if (currentHours >= dailyHours) break;

      const available = dailyHours - currentHours;
      const hoursToAdd = Math.min(available, topic.estimatedHours);

      todayTopics.push({
        name: topic.name,
        hours: hoursToAdd
      });

      currentHours += hoursToAdd;
    }

    res.json({
      day: 1,
      totalHours: currentHours,
      topics: todayTopics
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error getting today plan" });
  }
};


const getSubjectProgress = async (req, res) => {
  try {

    const { subjectId } = req.params;

    const total = await Topic.countDocuments({
      subject: subjectId,
      user: req.user._id
    });

    const completed = await Topic.countDocuments({
      subject: subjectId,
      user: req.user._id,
      isCompleted: true
    });

    const progress = total === 0 ? 0 : (completed / total) * 100;

    res.json({
      totalTopics: total,
      completedTopics: completed,
      progress: Math.round(progress)
    });

  } catch (error) {
    res.status(500).json({ message: "Error fetching progress" });
  }
};
export { generateStudyPlan,getTodayPlan ,getSubjectProgress};