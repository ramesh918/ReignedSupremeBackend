const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  role: { type: String, default: '' },
  company: { type: String, default: '' },
  linkedIn: { type: String, default: '' },
  metOn: { type: Date },
  context: { type: String, default: '' },
  tags: { type: [String], default: [] },
  notes: { type: String, default: '' },
  followUpDate: { type: Date, default: null },
}, { timestamps: true });

const Contact = mongoose.model('Contact', contactSchema);
module.exports = Contact;
