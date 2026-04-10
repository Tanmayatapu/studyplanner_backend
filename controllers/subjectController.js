import Subject from "../models/Subject.js";


export const createSubject = async (req, res) => {

  try {

    const { name, description, examDate, priority } = req.body;

    const subject = await Subject.create({
      name,
      description,
      examDate,
      priority,
      user: req.user._id
    });

   return res.status(201).json(subject);

  } catch (error) {

   return res.status(500).json({ message: "Error creating subject" });

  }

};

export const getSubjects = async (req, res) => {

  try {

    const subjects = await Subject.find({ user: req.user._id }).select('-user -description');

    res.json(subjects)

  } catch (error) {

   return res.status(500).json({ message: "Server error" });

  }

};


export const deleteSubject = async (req, res) => {

  try {
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    if (subject.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "Not authorized" });
    }

    await subject.deleteOne();

    res.json({ message: "Subject removed" });

  } catch (error) {

    res.status(500).json({ message: "Server error" });

  }

};


