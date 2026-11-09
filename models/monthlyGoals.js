const mongoose = require('mongoose');

const monthlyGoalsSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  startDate: {
    type: Date,
    required: true,
  },
  targetDate: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['ToDo', 'InProgress', 'Done'],
    default: 'ToDo',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  goalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'goals',
    required: true,
  },
  productivity: {
    type: Number,
    default: 0,
  },
  productionCare: {
    type: [String],
    default: [],
  },
}, { timestamps: true });

const monthlyGoals = mongoose.model('monthlyGoals', monthlyGoalsSchema);

module.exports = monthlyGoals;
