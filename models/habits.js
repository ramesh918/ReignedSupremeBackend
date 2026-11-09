const mongoose = require('mongoose');

const habitsSchema = new mongoose.Schema({
  weeklyGoalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'weeklyGoals',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  plannedPeriodInMinutes: {
    type: Number,
    required: true,
  },
  startTime: {
    type: Date,
    required: true,
  },
  endTime: {
    type: Date,
    required: true,
  },
  location: {
    type: String,
    required: true,
  },
  isDone: {
    type: Boolean,
    default: false,
  },
  productivity: {
    type: Number,
    default: 0,
  },
  seriesId: {
    type: String,
    default: null,
  },
  productionCare: {
    type: [String],
    default: [],
  },
  category: {
    type: String,
    enum: ['important', 'urgent', 'urgent_important'],
    default: 'important',
  },
}, { timestamps: true });

const Habits = mongoose.model('Habits', habitsSchema);

module.exports = Habits;
