import StudyLog from "../models/Studylog.js";

const SUBJECT_PRIORITY_WEIGHTS = {
  low: 1,
  medium: 2,
  high: 3,
};

const DIFFICULTY_WEIGHTS = {
  easy: 1,
  medium: 2,
  hard: 3,
};

const DAY_IN_MS = 1000 * 60 * 60 * 24;

const startOfDay = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

const addDays = (value, days) => {
  const date = startOfDay(value);
  date.setDate(date.getDate() + days);
  return date;
};

const dateKey = (value) => startOfDay(value).toISOString().slice(0, 10);

const roundToHalfHour = (value) => Math.round(value * 2) / 2;

const getDaysLeft = (examDate, currentDate) => {
  const diff = startOfDay(examDate) - startOfDay(currentDate);
  return Math.max(0, Math.ceil(diff / DAY_IN_MS));
};

const getUrgencyWeight = (examDate, currentDate) => {
  const daysLeft = getDaysLeft(examDate, currentDate);
  if (daysLeft <= 3) return 5;
  if (daysLeft <= 7) return 4;
  if (daysLeft <= 14) return 3;
  if (daysLeft <= 21) return 2;
  return 1;
};

const getRevisionGap = (difficulty) => {
  if (difficulty === "hard") return 1;
  if (difficulty === "medium") return 2;
  return 3;
};

const getMissedDays = async (userId) => {
  const lastLog = await StudyLog.findOne({ user: userId }).sort({ date: -1 });

  if (!lastLog) return 0;

  const today = startOfDay(new Date());
  const lastDate = startOfDay(lastLog.date);
  const diff = Math.ceil((today - lastDate) / DAY_IN_MS);

  return diff > 1 ? diff - 1 : 0;
};

const createStudyTask = (topic, subject) => ({
  type: "study",
  subjectId: subject._id.toString(),
  subject: subject.name,
  subjectPriority: subject.priority,
  examDate: startOfDay(subject.examDate),
  topicId: topic._id.toString(),
  topicName: topic.name,
  difficulty: topic.difficulty,
  remainingHours: Number(topic.remainingHours ?? Math.max(0, topic.estimatedHours - (topic.hoursStudied || 0))),
  originalHours: Number(topic.remainingHours ?? Math.max(0, topic.estimatedHours - (topic.hoursStudied || 0))),
});

const buildRevisionTask = (task, plannedDate) => {
  const examCutoff = addDays(task.examDate, -1);
  const desiredDate = addDays(plannedDate, getRevisionGap(task.difficulty));
  const scheduledDate = desiredDate > examCutoff ? examCutoff : desiredDate;
  const validDate = scheduledDate < plannedDate ? plannedDate : scheduledDate;
  const revisionHours = roundToHalfHour(Math.max(0.5, Math.min(2, task.originalHours / 3)));

  return {
    type: "revision",
    subjectId: task.subjectId,
    subject: task.subject,
    subjectPriority: task.subjectPriority,
    examDate: task.examDate,
    topicId: task.topicId,
    topicName: `Revision: ${task.topicName}`,
    sourceTopicName: task.topicName,
    difficulty: task.difficulty,
    remainingHours: revisionHours,
    originalHours: revisionHours,
    scheduledFor: startOfDay(validDate),
  };
};

const getTaskScore = (task, currentDate, missedDays) => {
  const urgency = getUrgencyWeight(task.examDate, currentDate);
  const subjectPriority = SUBJECT_PRIORITY_WEIGHTS[task.subjectPriority] || SUBJECT_PRIORITY_WEIGHTS.medium;
  const difficulty = DIFFICULTY_WEIGHTS[task.difficulty] || DIFFICULTY_WEIGHTS.medium;
  const remainingPressure = task.remainingHours >= 4 ? 2 : task.remainingHours >= 2 ? 1 : 0;
  const revisionBoost = task.type === "revision" ? 2 : 0;

  return urgency * 3 + subjectPriority * 2 + difficulty * 2 + remainingPressure + missedDays + revisionBoost;
};

const buildPlan = ({ subjects, topics, dailyHours, missedDays, subjectId = null }) => {
  const today = startOfDay(new Date());
  const filteredSubjects = subjectId
    ? subjects.filter((subject) => subject._id.toString() === subjectId.toString())
    : subjects;

  const subjectMap = new Map(filteredSubjects.map((subject) => [subject._id.toString(), subject]));
  const pendingTopics = topics
    .filter((topic) => subjectMap.has(topic.subject.toString()) && !topic.isCompleted)
    .map((topic) => createStudyTask(topic, subjectMap.get(topic.subject.toString())))
    .filter((task) => task.remainingHours > 0);

  if (!pendingTopics.length) {
    return {
      totalDays: 0,
      subjects: filteredSubjects.map((subject) => subject.name),
      plan: [],
      today: null,
      needsAttention: false,
    };
  }

  const maxExamDate = filteredSubjects.reduce((latest, subject) => {
    const exam = startOfDay(subject.examDate);
    return exam > latest ? exam : latest;
  }, today);

  const availableDays = Math.max(1, Math.ceil((maxExamDate - today) / DAY_IN_MS) + 1);
  const requiredStudyHours = pendingTopics.reduce((sum, task) => sum + task.remainingHours, 0);
  const needsAttention = requiredStudyHours > availableDays * dailyHours;
  const revisionQueue = new Map();
  const studyTasks = pendingTopics.map((task) => ({ ...task }));
  const plan = [];

  for (let offset = 0; offset < availableDays; offset += 1) {
    const currentDate = addDays(today, offset);
    let remainingCapacity = dailyHours;
    const entries = [];
    const todayRevisionTasks = (revisionQueue.get(dateKey(currentDate)) || []).filter((task) => task.remainingHours > 0);
    todayRevisionTasks.sort((left, right) => getTaskScore(right, currentDate, missedDays) - getTaskScore(left, currentDate, missedDays));

    for (const revisionTask of todayRevisionTasks) {
      if (remainingCapacity <= 0) break;

      const chunk = Math.min(remainingCapacity, revisionTask.remainingHours);
      entries.push({
        subject: revisionTask.subject,
        topicId: revisionTask.topicId,
        name: revisionTask.topicName,
        hours: roundToHalfHour(chunk),
        type: "revision",
        difficulty: revisionTask.difficulty,
      });

      revisionTask.remainingHours = roundToHalfHour(Math.max(0, revisionTask.remainingHours - chunk));
      remainingCapacity = roundToHalfHour(Math.max(0, remainingCapacity - chunk));
    }

    while (remainingCapacity > 0) {
      const availableTasks = studyTasks
        .filter((task) => task.remainingHours > 0 && task.examDate >= currentDate)
        .sort((left, right) => getTaskScore(right, currentDate, missedDays) - getTaskScore(left, currentDate, missedDays));

      if (!availableTasks.length) break;

      const task = availableTasks[0];
      const chunk = Math.min(remainingCapacity, task.remainingHours);

      entries.push({
        subject: task.subject,
        topicId: task.topicId,
        name: task.topicName,
        hours: roundToHalfHour(chunk),
        type: "study",
        difficulty: task.difficulty,
      });

      task.remainingHours = roundToHalfHour(Math.max(0, task.remainingHours - chunk));
      remainingCapacity = roundToHalfHour(Math.max(0, remainingCapacity - chunk));

      if (task.remainingHours === 0) {
        const revisionTask = buildRevisionTask(task, currentDate);
        const revisionDateKey = dateKey(revisionTask.scheduledFor);
        const existing = revisionQueue.get(revisionDateKey) || [];
        revisionQueue.set(revisionDateKey, [...existing, revisionTask]);
      }
    }

    if (entries.length > 0) {
      plan.push({
        day: offset + 1,
        date: dateKey(currentDate),
        topics: entries,
      });
    }
  }

  const todayPlan = plan.find((entry) => entry.date === dateKey(today)) || null;

  return {
    totalDays: availableDays,
    subjects: filteredSubjects.map((subject) => subject.name),
    plan,
    today: todayPlan,
    needsAttention,
  };
};

export {
  addDays,
  buildPlan,
  dateKey,
  getMissedDays,
  roundToHalfHour,
  startOfDay,
};
