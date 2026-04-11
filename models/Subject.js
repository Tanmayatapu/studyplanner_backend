import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema(
{
  name: {
    type: String,
    required: true
  },

  description: {
    type: String
  },

  examDate: {
    type: Date
  },

  priority: {
    type: String,
    enum: ["low", "medium", "high"],
    default: "medium"
  },

  preferredStudySlot: {
    type: String,
    enum: ["morning", "afternoon", "evening"],
    default: "evening"
  },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }

},
{ timestamps: true }
);

const Subject = mongoose.model("Subject", subjectSchema);

export default Subject;
