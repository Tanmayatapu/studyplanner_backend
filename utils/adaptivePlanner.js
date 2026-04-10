import StudyLog from "../models/Studylog.js";

export const getMissedDays = async (userId) => {

  const lastLog = await StudyLog.findOne({ user: userId })
    .sort({ date: -1 });

  if (!lastLog) return 0;

  const today = new Date();
  const lastDate = new Date(lastLog.date);

  const diff = Math.ceil((today - lastDate) / (1000 * 60 * 60 * 24));

  return diff > 1 ? diff - 1 : 0;
};