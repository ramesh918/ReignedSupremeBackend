const mongoose = require('mongoose');

const learningSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  type: {
    type: String,
    enum: ['Book', 'Course', 'Video', 'Article', 'Podcast', 'Mentor'],
    required: true,
  },
  source: { type: String, default: '' },
  status: {
    type: String,
    enum: ['Planned', 'InProgress', 'Completed'],
    default: 'Planned',
  },
  startDate: { type: Date, default: null },
  completedDate: { type: Date, default: null },
  keyTakeaways: { type: [String], default: [] },
  linkedContactId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contact', default: null },
  tags: { type: [String], default: [] },
}, { timestamps: true });

const Learning = mongoose.model('Learning', learningSchema);
module.exports = Learning;
