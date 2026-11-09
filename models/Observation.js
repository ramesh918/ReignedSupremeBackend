const mongoose = require('mongoose');

const observationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  observation: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    enum: ['suffering_comes', 'suffering_goes', 'happiness_comes', 'happiness_goes'],
    required: true,
  },
}, { timestamps: true });

module.exports = mongoose.model('Observation', observationSchema);
