const KantakaSodhana = require('../models/KantakaSodhana');

exports.upsertEntry = async (req, res) => {
  try {
    const { date, notes, intensity, remedies, observations } = req.body;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'date required in YYYY-MM-DD format' });
    }

    const entry = await KantakaSodhana.findOneAndUpdate(
      { userId: req.user._id, date },
      { notes, intensity, remedies, observations },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(200).json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getEntriesByMonth = async (req, res) => {
  try {
    const { month } = req.query; // YYYY-MM
    if (!month) return res.status(400).json({ error: 'month query param required (YYYY-MM)' });

    const entries = await KantakaSodhana.find({
      userId: req.user._id,
      date: { $regex: `^${month}` },
    }).sort({ date: -1 });

    res.status(200).json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getEntryByDate = async (req, res) => {
  try {
    const { date } = req.params;
    const entry = await KantakaSodhana.findOne({ userId: req.user._id, date });
    res.status(200).json(entry || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteEntry = async (req, res) => {
  try {
    const entry = await KantakaSodhana.findOne({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ message: 'Entry not found' });

    await KantakaSodhana.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Entry deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
