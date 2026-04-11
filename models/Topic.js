import mongoose from "mongoose";

const topicSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true,
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },

    estimatedHours: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },

    hoursStudied: {
      type: Number,
      default: 0,
      min: 0,
    },

    remainingHours: {
      type: Number,
      default: function defaultRemainingHours() {
        return this.estimatedHours;
      },
      min: 0,
    },

    revisionCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastStudiedAt: {
      type: Date,
      default: null,
    },

    isCompleted: {
      type: Boolean,
      default: false,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

const Topic = mongoose.model("Topic", topicSchema);

export default Topic;
