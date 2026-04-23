const mongoose = require('mongoose');

const choicesSchema = new mongoose.Schema({
  become: {
    type: String,
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, { timestamps: true });

// Compound unique index: same choice name allowed for different users
choicesSchema.index({ become: 1, userId: 1 }, { unique: true });

const choices = mongoose.model('choices', choicesSchema);

module.exports = choices;
