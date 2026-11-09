const mongoose = require('mongoose');

const ideaSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  category: {
    type: String,
    enum: ['Business', 'Personal', 'Tech', 'Creative', 'Health', 'Finance', 'Other'],
    required: true,
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium',
  },
  status: {
    type: String,
    enum: ['Raw', 'Exploring', 'InProgress', 'Implemented', 'Discarded'],
    default: 'Raw',
  },
  description: { type: String, default: '' },
  actionPlan: { type: String, default: '' },
  benefits: { type: [String], default: [] },
  tags: { type: [String], default: [] },
}, { timestamps: true });

const Idea = mongoose.model('Idea', ideaSchema);
module.exports = Idea;
