const mongoose = require('mongoose');

const kantakaSodhanaSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  notes: { type: String, default: '' },
  intensity: {
    type: String,
    enum: ['Severe', 'High', 'Moderate', 'Low', 'Resolved'],
    default: 'Moderate',
  },
  remedies: { type: [String], default: [] },
  observations: { type: [String], default: [] },
}, { timestamps: true });

kantakaSodhanaSchema.index({ userId: 1, date: 1 }, { unique: true });

const KantakaSodhana = mongoose.model('KantakaSodhana', kantakaSodhanaSchema);
module.exports = KantakaSodhana;
