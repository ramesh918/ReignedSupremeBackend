const Learning = require('../models/Learning');

exports.createLearning = async (req, res) => {
  try {
    const learning = new Learning({ ...req.body, userId: req.user._id });
    await learning.save();
    res.status(201).json(learning);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getLearnings = async (req, res) => {
  try {
    const { learningType } = req.query;
    const filter = { userId: req.user._id };
    if (learningType) filter.learningType = learningType;
    const learnings = await Learning.find(filter).sort({ createdAt: -1 });
    res.status(200).json(learnings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getLearningStats = async (req, res) => {
  try {
    const all = await Learning.find({ userId: req.user._id });
    const byLearningType = { 'Self-Reflection': 0, 'From Mistakes': 0, 'From Others': 0, 'Self-Improvement': 0 };
    all.forEach((l) => {
      if (byLearningType.hasOwnProperty(l.learningType)) byLearningType[l.learningType]++;
    });
    res.status(200).json({ total: all.length, byLearningType });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateLearning = async (req, res) => {
  try {
    const learning = await Learning.findOne({ _id: req.params.id, userId: req.user._id });
    if (!learning) return res.status(404).json({ message: 'Learning item not found' });
    Object.assign(learning, req.body);
    await learning.save();
    res.status(200).json(learning);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteLearning = async (req, res) => {
  try {
    const learning = await Learning.findOne({ _id: req.params.id, userId: req.user._id });
    if (!learning) return res.status(404).json({ message: 'Learning item not found' });
    await Learning.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Learning item deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
