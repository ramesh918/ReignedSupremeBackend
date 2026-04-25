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
    const { status, type } = req.query;
    const filter = { userId: req.user._id };
    if (status) filter.status = status;
    if (type) filter.type = type;
    const learnings = await Learning.find(filter).sort({ createdAt: -1 });
    res.status(200).json(learnings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getLearningStats = async (req, res) => {
  try {
    const all = await Learning.find({ userId: req.user._id });
    const byStatus = { Planned: 0, InProgress: 0, Completed: 0 };
    const byType = {};
    all.forEach((l) => {
      byStatus[l.status]++;
      byType[l.type] = (byType[l.type] || 0) + 1;
    });
    res.status(200).json({ total: all.length, byStatus, byType });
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
