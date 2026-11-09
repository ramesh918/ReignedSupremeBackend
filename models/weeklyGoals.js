const mongoose = require('mongoose');

const weeklyGoalsSchema = new mongoose.Schema({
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
  monthlyGoalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'monthlyGoals', // Fixed: was 'MonthlyGoals'
    required: true,
  },
  productivity: {
    type: Number,
    default: 0,
  },
}, { timestamps: true });

const weeklyGoals = mongoose.model('weeklyGoals', weeklyGoalsSchema);

module.exports = weeklyGoals;
