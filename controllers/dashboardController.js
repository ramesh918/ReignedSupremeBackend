const Habits = require('../models/habits');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
const Stock = require('../models/Stock');
const Journal = require('../models/Journal');
const Goals = require('../models/Goals');
const Contact = require('../models/Contact');
const Learning = require('../models/Learning');
const moment = require('moment-timezone');

exports.getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user._id;
    const today = moment.tz('Asia/Kolkata').format('YYYY-MM-DD');
    const month = moment.tz('Asia/Kolkata').format('YYYY-MM');

    // Today's habits
    const startOfDay = moment.tz(today, 'YYYY-MM-DD', 'Asia/Kolkata').startOf('day').toDate();
    const endOfDay = moment.tz(today, 'YYYY-MM-DD', 'Asia/Kolkata').endOf('day').toDate();
    const todayHabits = await Habits.find({ userId, startTime: { $gte: startOfDay, $lte: endOfDay } });
    const habitsDone = todayHabits.filter((h) => h.isDone).length;

    // Month expenses vs budget
    const startOfMonth = moment.tz(month, 'YYYY-MM', 'Asia/Kolkata').startOf('month').toDate();
    const endOfMonth = moment.tz(month, 'YYYY-MM', 'Asia/Kolkata').endOf('month').toDate();
    const expenseAgg = await Expense.aggregate([
      { $match: { userId, date: { $gte: startOfMonth, $lte: endOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const monthExpense = expenseAgg[0]?.total ?? 0;
    const budget = await Budget.findOne({ userId, month });
    const monthBudget = budget?.totalLimit ?? 0;

    // Portfolio
    const stocks = await Stock.find({ userId });
    const totalInvested = stocks.reduce((s, st) => s + st.quantity * st.buyPrice, 0);

    // Journal streak (consecutive days ending today with entries)
    const last30Days = [];
    for (let i = 0; i < 30; i++) {
      last30Days.push(moment.tz('Asia/Kolkata').subtract(i, 'days').format('YYYY-MM-DD'));
    }
    const recentJournals = await Journal.find({ userId, date: { $in: last30Days } }).select('date');
    const journalDates = new Set(recentJournals.map((j) => j.date));
    let streak = 0;
    for (const d of last30Days) {
      if (journalDates.has(d)) streak++;
      else break;
    }

    // Active goals
    const activeGoals = await Goals.countDocuments({ userId, status: { $in: ['ToDo', 'InProgress'] } });

    // Follow-up contacts due this week
    const inSevenDays = moment.tz('Asia/Kolkata').add(7, 'days').endOf('day').toDate();
    const followUps = await Contact.countDocuments({ userId, followUpDate: { $gte: new Date(), $lte: inSevenDays } });

    // In-progress learnings
    const inProgressLearnings = await Learning.countDocuments({ userId, status: 'InProgress' });

    res.status(200).json({
      habits: { done: habitsDone, total: todayHabits.length },
      expenses: { spent: monthExpense, budget: monthBudget, pct: monthBudget > 0 ? Math.min((monthExpense / monthBudget) * 100, 100) : 0 },
      portfolio: { totalInvested, stockCount: stocks.length },
      journal: { streak, lastEntry: last30Days.find((d) => journalDates.has(d)) ?? null },
      goals: { active: activeGoals },
      network: { followUpsDue: followUps },
      learning: { inProgress: inProgressLearnings },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
