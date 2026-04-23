const Journal = require('../models/Journal');

exports.upsertJournal = async (req, res) => {
  try {
    const { date, content, mood, highlights, gratitude } = req.body;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'date required in YYYY-MM-DD format' });
    }

    const entry = await Journal.findOneAndUpdate(
      { userId: req.user._id, date },
      { content, mood, highlights, gratitude },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(200).json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getJournalsByMonth = async (req, res) => {
  try {
    const { month } = req.query; // YYYY-MM
    if (!month) return res.status(400).json({ error: 'month query param required (YYYY-MM)' });

    const entries = await Journal.find({
      userId: req.user._id,
      date: { $regex: `^${month}` },
    }).sort({ date: -1 });

    res.status(200).json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getJournalByDate = async (req, res) => {
  try {
    const { date } = req.params;
    const entry = await Journal.findOne({ userId: req.user._id, date });
    res.status(200).json(entry || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteJournal = async (req, res) => {
  try {
    const entry = await Journal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ message: 'Journal entry not found' });

    await Journal.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Journal entry deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
