const Habits = require('../models/habits');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
const Pattern = require('../models/Pattern');
const Journal = require('../models/Journal');
const Goals = require('../models/Goals');
const Contact = require('../models/Contact');
const Learning = require('../models/Learning');
const KantakaSodhana = require('../models/KantakaSodhana');
const moment = require('moment-timezone');

exports.getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user._id;
    const { startDate, endDate } = req.query;

    // Use provided dates or default to today and last 30 days
    let rangeStart, rangeEnd;
    if (startDate && endDate) {
      rangeStart = moment.tz(startDate, 'YYYY-MM-DD', 'Asia/Kolkata').startOf('day').toDate();
      rangeEnd = moment.tz(endDate, 'YYYY-MM-DD', 'Asia/Kolkata').endOf('day').toDate();
    } else {
      // Default: last 30 days to today
      rangeStart = moment.tz('Asia/Kolkata').subtract(30, 'days').startOf('day').toDate();
      rangeEnd = moment.tz('Asia/Kolkata').endOf('day').toDate();
    }

    const today = moment.tz('Asia/Kolkata').format('YYYY-MM-DD');
    const month = moment.tz('Asia/Kolkata').format('YYYY-MM');

    // Today's habits (always show today's)
    const startOfDay = moment.tz(today, 'YYYY-MM-DD', 'Asia/Kolkata').startOf('day').toDate();
    const endOfDay = moment.tz(today, 'YYYY-MM-DD', 'Asia/Kolkata').endOf('day').toDate();
    const todayHabits = await Habits.find({ userId, startTime: { $gte: startOfDay, $lte: endOfDay } });
    const habitsDone = todayHabits.filter((h) => h.isDone).length;

    // Habit productivity within selected range
    const rangeHabits = await Habits.find({ userId, startTime: { $gte: rangeStart, $lte: rangeEnd } });
    const rangeDone = rangeHabits.filter((h) => h.isDone);
    const avgProductivity = rangeDone.length > 0
      ? Math.round(rangeDone.reduce((s, h) => s + (h.productivity || 0), 0) / rangeDone.length)
      : 0;
    const completionPct = rangeHabits.length > 0
      ? Math.round((rangeDone.length / rangeHabits.length) * 100)
      : 0;

    // Expenses within selected range
    const expenseAgg = await Expense.aggregate([
      { $match: { userId, date: { $gte: rangeStart, $lte: rangeEnd } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const rangeExpense = expenseAgg[0]?.total ?? 0;
    const budget = await Budget.findOne({ userId, month });
    const monthBudget = budget ? budget.items.reduce((s, item) => s + (item.expectedAmount || 0), 0) : 0;

    // Patterns
    const patternCount = await Pattern.countDocuments({ userId });
    const activePatterns = await Pattern.countDocuments({ userId, status: 'Active' });

    // Journal entries within selected range
    const journalEntries = await Journal.find({ userId, createdAt: { $gte: rangeStart, $lte: rangeEnd } }).select('date');
    const lastJournalEntry = journalEntries.length > 0 ? moment(journalEntries[0].createdAt).format('YYYY-MM-DD') : null;

    // Active goals
    const activeGoals = await Goals.countDocuments({ userId, status: { $in: ['ToDo', 'InProgress'] } });

    // Follow-up contacts due within selected range
    const followUps = await Contact.countDocuments({ userId, followUpDate: { $gte: rangeStart, $lte: rangeEnd } });

    // Reflections within selected range
    const rangeReflections = await Learning.countDocuments({ userId, createdAt: { $gte: rangeStart, $lte: rangeEnd } });

    // Get habits by goal within selected range
    const weeklyGoalsData = await require('../models/weeklyGoals').find({ userId }).select('_id monthlyGoalId');
    const monthlyGoalsData = await require('../models/monthlyGoals').find({ userId }).select('_id goalId title');

    const habitsByGoalMap = {};
    for (const mgd of monthlyGoalsData) {
      habitsByGoalMap[mgd._id.toString()] = { goalId: mgd.goalId, goalTitle: mgd.title, completed: 0, total: 0 };
    }

    for (const wgd of weeklyGoalsData) {
      const mgId = wgd.monthlyGoalId.toString();
      if (habitsByGoalMap[mgId]) {
        const weeklyHabits = await Habits.find({ weeklyGoalId: wgd._id, startTime: { $gte: rangeStart, $lte: rangeEnd } });
        habitsByGoalMap[mgId].total += weeklyHabits.length;
        habitsByGoalMap[mgId].completed += weeklyHabits.filter(h => h.isDone).length;
      }
    }

    const habitsByGoal = Object.values(habitsByGoalMap).filter(g => g.total > 0);

    res.status(200).json({
      habits: { done: habitsDone, total: todayHabits.length },
      habitProductivity: { done: rangeDone.length, total: rangeHabits.length, completionPct, avgProductivity },
      habitsByGoal,
      expenses: { spent: rangeExpense, budget: monthBudget, pct: monthBudget > 0 ? Math.min((rangeExpense / monthBudget) * 100, 100) : 0 },
      patterns: { total: patternCount, active: activePatterns },
      journal: { streak: journalEntries.length, lastEntry: lastJournalEntry },
      goals: { active: activeGoals },
      network: { followUpsDue: followUps },
      learning: { thisMonth: rangeReflections },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
