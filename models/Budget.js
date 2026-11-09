const mongoose = require('mongoose');

const budgetItemSchema = new mongoose.Schema({
  name:           { type: String, required: true },
  category:       { type: String, enum: ['bill', 'loan', 'invest', 'hand_loan', 'other'], default: 'other' },
  expectedAmount: { type: Number, default: 0 },
  actualAmount:   { type: Number, default: 0 },
  status:         { type: String, enum: ['done', 'not_done', 'in_progress'], default: 'not_done' },
  remarks:        { type: String, default: '' },
});

budgetItemSchema.virtual('remainingAmount').get(function() {
  return this.expectedAmount - this.actualAmount;
});

const incomeSourceSchema = new mongoose.Schema({
  name:   { type: String, required: true },
  amount: { type: Number, default: 0 },
});

const budgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month:  { type: String, required: true }, // YYYY-MM
  salary: { type: Number, default: 0 },
  items:  { type: [budgetItemSchema], default: [] },
  income: { type: [incomeSourceSchema], default: [] },
}, { timestamps: true });

budgetSchema.index({ userId: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
