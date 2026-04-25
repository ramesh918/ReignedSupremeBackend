const mongoose = require('mongoose');

const goalsUpdateSchema = new mongoose.Schema({
  goalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'goals', // Fixed: was 'Goals'
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  update: {
    type: String,
    required: true,
  },
  date: {
    type: Date,
    required: true,
    index: true,
  },
}, { timestamps: true });

const goalsUpdate = mongoose.model('goalsUpdate', goalsUpdateSchema);

module.exports = goalsUpdate;
