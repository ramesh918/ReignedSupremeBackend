const Idea = require('../models/Idea');

exports.createIdea = async (req, res) => {
  try {
    const idea = new Idea({ ...req.body, userId: req.user._id });
    await idea.save();
    res.status(201).json(idea);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getIdeas = async (req, res) => {
  try {
    const { status, category, priority } = req.query;
    const filter = { userId: req.user._id };
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    const ideas = await Idea.find(filter).sort({ createdAt: -1 });
    res.status(200).json(ideas);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getIdeaStats = async (req, res) => {
  try {
    const all = await Idea.find({ userId: req.user._id });
    const byStatus = { Raw: 0, Exploring: 0, InProgress: 0, Implemented: 0, Discarded: 0 };
    const byPriority = { Low: 0, Medium: 0, High: 0 };
    const byCategory = {};
    all.forEach((i) => {
      byStatus[i.status]++;
      byPriority[i.priority]++;
      byCategory[i.category] = (byCategory[i.category] || 0) + 1;
    });
    res.status(200).json({ total: all.length, byStatus, byPriority, byCategory });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateIdea = async (req, res) => {
  try {
    const idea = await Idea.findOne({ _id: req.params.id, userId: req.user._id });
    if (!idea) return res.status(404).json({ message: 'Idea not found' });
    Object.assign(idea, req.body);
    await idea.save();
    res.status(200).json(idea);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteIdea = async (req, res) => {
  try {
    const idea = await Idea.findOne({ _id: req.params.id, userId: req.user._id });
    if (!idea) return res.status(404).json({ message: 'Idea not found' });
    await Idea.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Idea deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
