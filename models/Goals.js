const mongoose = require('mongoose');

const goalsSchema = new mongoose.Schema({
  goal: {
    type: String,
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  startDate: {
    type: Date,
    required: true,
    index: true,
  },
  targetDate: {
    type: Date,
    required: true,
  },
  choiceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'choices',
    required: true,
  },
  status: {
    type: String,
    enum: ['ToDo', 'InProgress', 'Done'],
    default: 'ToDo',
    required: true,
  },
  productivity: {
    type: Number,
    default: 0,
  },
}, { timestamps: true });

const goals = mongoose.model('goals', goalsSchema);

module.exports = goals;
