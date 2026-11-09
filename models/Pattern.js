const mongoose = require('mongoose');

const patternSchema = new mongoose.Schema({
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:        { type: String, required: true },
  origin:       { type: String, enum: ['Brain', 'Body'], required: true },
  type:         { type: String, enum: ['Good', 'Bad', 'Neutral'], required: true },
  action:       { type: String, enum: ['Enforce', 'Decrease', 'Monitor'], required: true },
  status:       { type: String, enum: ['Active', 'Working', 'Transformed'], default: 'Active' },
  description:  { type: String, default: '' },
  triggers:     { type: [String], default: [] },
  advantages:   { type: [String], default: [] },
  disadvantages:{ type: [String], default: [] },
  tags:         { type: [String], default: [] },
}, { timestamps: true });

const Pattern = mongoose.model('Pattern', patternSchema);
module.exports = Pattern;
