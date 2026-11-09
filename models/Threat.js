const mongoose = require('mongoose');

const threatSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  category: {
    type: String,
    enum: ['Financial', 'Health', 'Career', 'Relationship', 'Mental', 'External', 'Other'],
    required: true,
  },
  severity: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium',
  },
  status: {
    type: String,
    enum: ['Identified', 'Monitoring', 'Mitigated', 'Resolved'],
    default: 'Identified',
  },
  description: { type: String, default: '' },
  mitigationPlan: { type: String, default: '' },
  impacts: { type: [String], default: [] },
  tags: { type: [String], default: [] },
}, { timestamps: true });

const Threat = mongoose.model('Threat', threatSchema);
module.exports = Threat;
