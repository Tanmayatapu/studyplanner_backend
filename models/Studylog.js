import mongoose from "mongoose";

const studyLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subject",
    required: true
  },

  date: {
    type: Date,
    default: Date.now
  },

  topicsStudied: [
    {
      topicId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Topic"
      },
      hoursSpent: Number
    }
  ],

  totalHours: {
    type: Number,
    default: 0
  }

}, { timestamps: true });

const StudyLog = mongoose.model("StudyLog", studyLogSchema);

export default StudyLog;