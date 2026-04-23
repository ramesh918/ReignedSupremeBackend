const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const moment = require('moment-timezone');

const CATEGORIES = ['Food', 'Transport', 'Entertainment', 'Health', 'Shopping', 'Bills', 'Other'];

exports.upsertBudget = async (req, res) => {
  try {
    const { month, totalLimit, categoryLimits } = req.body;
    if (!month || !totalLimit) {
      return res.status(400).json({ error: 'month (YYYY-MM) and totalLimit are required' });
    }
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ error: 'month must be in YYYY-MM format' });
    }

    const budget = await Budget.findOneAndUpdate(
      { userId: req.user._id, month },
      { totalLimit, categoryLimits: categoryLimits || {} },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(200).json(budget);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBudget = async (req, res) => {
  try {
    const { month } = req.query;
    if (!month) return res.status(400).json({ error: 'month query param required (YYYY-MM)' });

    const budget = await Budget.findOne({ userId: req.user._id, month });
    res.status(200).json(budget || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBudgetVsActual = async (req, res) => {
  try {
    const { month } = req.query;
    if (!month) return res.status(400).json({ error: 'month query param required (YYYY-MM)' });

    const budget = await Budget.findOne({ userId: req.user._id, month });

    const start = moment.tz(month, 'YYYY-MM', 'Asia/Kolkata').startOf('month').toDate();
    const end = moment.tz(month, 'YYYY-MM', 'Asia/Kolkata').endOf('month').toDate();

    const actualAgg = await Expense.aggregate([
      { $match: { userId: req.user._id, date: { $gte: start, $lte: end } } },
      { $group: { _id: '$category', spent: { $sum: '$amount' } } },
    ]);

    const actualMap = {};
    actualAgg.forEach((a) => { actualMap[a._id] = a.spent; });

    const totalSpent = Object.values(actualMap).reduce((s, v) => s + v, 0);
    const totalLimit = budget?.totalLimit ?? 0;
    const categoryLimits = budget ? Object.fromEntries(budget.categoryLimits) : {};

    const breakdown = CATEGORIES.map((cat) => ({
      category: cat,
      limit: categoryLimits[cat] ?? 0,
      spent: actualMap[cat] ?? 0,
      overBudget: (actualMap[cat] ?? 0) > (categoryLimits[cat] ?? 0) && (categoryLimits[cat] ?? 0) > 0,
    }));

    res.status(200).json({
      month,
      totalLimit,
      totalSpent,
      remaining: totalLimit - totalSpent,
      overBudget: totalSpent > totalLimit && totalLimit > 0,
      breakdown,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
