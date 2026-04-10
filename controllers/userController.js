import User from "../models/User.js";

const updatePreferences = async (req, res) => {
  try {

    const { dailyStudyHours, breakTime, preferredStudyTime } = req.body;

    // Validation
    if (dailyStudyHours && (dailyStudyHours < 1 || dailyStudyHours > 12)) {
      return res.status(400).json({
        message: "Daily study hours must be between 1 and 12"
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.studyPreferences = {
      dailyStudyHours: dailyStudyHours || user.studyPreferences.dailyStudyHours,
      breakTime: breakTime || user.studyPreferences.breakTime,
      preferredStudyTime: preferredStudyTime || user.studyPreferences.preferredStudyTime
    };

    await user.save();

    res.json({
      message: "Preferences updated",
      studyPreferences: user.studyPreferences
    });

  } catch (error) {
    res.status(500).json({ message: "Error updating preferences" });
  }
};

export { updatePreferences };