const Threat = require('../models/Threat');

exports.createThreat = async (req, res) => {
  try {
    const threat = new Threat({ ...req.body, userId: req.user._id });
    await threat.save();
    res.status(201).json(threat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getThreats = async (req, res) => {
  try {
    const { status, category, severity } = req.query;
    const filter = { userId: req.user._id };
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (severity) filter.severity = severity;
    const threats = await Threat.find(filter).sort({ createdAt: -1 });
    res.status(200).json(threats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getThreatStats = async (req, res) => {
  try {
    const all = await Threat.find({ userId: req.user._id });
    const byStatus = { Identified: 0, Monitoring: 0, Mitigated: 0, Resolved: 0 };
    const bySeverity = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    const byCategory = {};
    all.forEach((t) => {
      byStatus[t.status]++;
      bySeverity[t.severity]++;
      byCategory[t.category] = (byCategory[t.category] || 0) + 1;
    });
    res.status(200).json({ total: all.length, byStatus, bySeverity, byCategory });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateThreat = async (req, res) => {
  try {
    const threat = await Threat.findOne({ _id: req.params.id, userId: req.user._id });
    if (!threat) return res.status(404).json({ message: 'Threat not found' });
    Object.assign(threat, req.body);
    await threat.save();
    res.status(200).json(threat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteThreat = async (req, res) => {
  try {
    const threat = await Threat.findOne({ _id: req.params.id, userId: req.user._id });
    if (!threat) return res.status(404).json({ message: 'Threat not found' });
    await Threat.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Threat deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
