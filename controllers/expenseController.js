const Expense = require('../models/Expense');
const expenseValidationSchema = require('../validations/expenseValidation');
const moment = require('moment-timezone');

exports.createExpense = async (req, res) => {
  try {
    const { error, value } = expenseValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const expense = new Expense({ ...value, userId: req.user._id });
    await expense.save();
    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getExpenses = async (req, res) => {
  try {
    const { month } = req.query; // format: YYYY-MM
    let filter = { userId: req.user._id };

    if (month) {
      const start = moment.tz(month, 'YYYY-MM', 'Asia/Kolkata').startOf('month').toDate();
      const end = moment.tz(month, 'YYYY-MM', 'Asia/Kolkata').endOf('month').toDate();
      filter.date = { $gte: start, $lte: end };
    }

    const expenses = await Expense.find(filter).sort({ date: -1 });
    res.status(200).json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getExpenseSummary = async (req, res) => {
  try {
    const { month } = req.query; // format: YYYY-MM
    if (!month) return res.status(400).json({ error: 'month query param required (YYYY-MM)' });

    const start = moment.tz(month, 'YYYY-MM', 'Asia/Kolkata').startOf('month').toDate();
    const end = moment.tz(month, 'YYYY-MM', 'Asia/Kolkata').endOf('month').toDate();

    const summary = await Expense.aggregate([
      { $match: { userId: req.user._id, date: { $gte: start, $lte: end } } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]);

    const total = summary.reduce((acc, s) => acc + s.total, 0);
    res.status(200).json({ month, summary, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });
    if (!expense) return res.status(404).json({ message: 'Expense not found' });

    Object.assign(expense, req.body);
    await expense.save();
    res.status(200).json(expense);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id });
    if (!expense) return res.status(404).json({ message: 'Expense not found' });

    await Expense.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
