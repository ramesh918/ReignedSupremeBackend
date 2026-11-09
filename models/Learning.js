const mongoose = require('mongoose');

const learningSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  learningType: {
    type: String,
    enum: ['Self-Reflection', 'From Mistakes', 'From Others', 'Self-Improvement'],
    required: true,
  },
  content: { type: String, default: '' },
  keyInsights: { type: [String], default: [] },
  actionItems: { type: [String], default: [] },
  tags: { type: [String], default: [] },
}, { timestamps: true });

const Learning = mongoose.model('Learning', learningSchema);
module.exports = Learning;
