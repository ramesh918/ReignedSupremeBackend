const mongoose = require('mongoose');

const journalSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  content: { type: String, default: '' },
  mood: {
    type: String,
    enum: ['Great', 'Good', 'Neutral', 'Bad', 'Terrible'],
    default: 'Neutral',
  },
  highlights: { type: [String], default: [] },
  gratitude: { type: [String], default: [] },
}, { timestamps: true });

journalSchema.index({ userId: 1, date: 1 }, { unique: true });

const Journal = mongoose.model('Journal', journalSchema);
module.exports = Journal;
