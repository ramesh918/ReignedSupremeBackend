const Pattern = require('../models/Pattern');

exports.createPattern = async (req, res) => {
  try {
    const pattern = new Pattern({ ...req.body, userId: req.user._id });
    await pattern.save();
    res.status(201).json(pattern);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getPatterns = async (req, res) => {
  try {
    const { type, origin, action, status } = req.query;
    const filter = { userId: req.user._id };
    if (type)   filter.type   = type;
    if (origin) filter.origin = origin;
    if (action) filter.action = action;
    if (status) filter.status = status;
    const patterns = await Pattern.find(filter).sort({ createdAt: -1 });
    res.status(200).json(patterns);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getPatternStats = async (req, res) => {
  try {
    const all = await Pattern.find({ userId: req.user._id });
    const byType   = { Good: 0, Bad: 0, Neutral: 0 };
    const byOrigin = { Brain: 0, Body: 0 };
    const byAction = { Enforce: 0, Decrease: 0, Monitor: 0 };
    const byStatus = { Active: 0, Working: 0, Transformed: 0 };
    all.forEach((p) => {
      byType[p.type]++;
      byOrigin[p.origin]++;
      byAction[p.action]++;
      byStatus[p.status]++;
    });
    res.status(200).json({ total: all.length, byType, byOrigin, byAction, byStatus });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updatePattern = async (req, res) => {
  try {
    const pattern = await Pattern.findOne({ _id: req.params.id, userId: req.user._id });
    if (!pattern) return res.status(404).json({ message: 'Pattern not found' });
    Object.assign(pattern, req.body);
    await pattern.save();
    res.status(200).json(pattern);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deletePattern = async (req, res) => {
  try {
    const pattern = await Pattern.findOne({ _id: req.params.id, userId: req.user._id });
    if (!pattern) return res.status(404).json({ message: 'Pattern not found' });
    await Pattern.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Pattern deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
