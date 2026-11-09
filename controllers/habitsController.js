const weeklyGoals  = require('../models/weeklyGoals');
const monthlyGoals = require('../models/monthlyGoals');
const Goals        = require('../models/Goals');
const habits = require('../models/habits');
const moment = require('moment-timezone');
const habitsValidationSchema = require('../validations/habitsValidation');

exports.createHabit = async (req, res) => {
  try {
    const { error } = habitsValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    // Verify the weeklyGoalId belongs to the authenticated user
    const weeklyGoalExists = await weeklyGoals.findOne({ _id: req.body.weeklyGoalId, userId: req.user._id });
    if (!weeklyGoalExists) return res.status(404).json({ error: 'Weekly goal not found' });

    // Check for overlapping habit time slot
    const { startTime, endTime } = req.body;
    const overlappingHabit = await habits.findOne({
      userId: req.user._id,
      startTime: { $lt: new Date(endTime) },
      endTime: { $gt: new Date(startTime) },
    });
    if (overlappingHabit) {
      return res.status(409).json({ error: 'A habit with an overlapping time period already exists', overlappingHabit });
    }

    req.body.userId = req.user._id;
    req.body.isDone = false;
    req.body.productivity = 0;

    const habit = new habits(req.body);
    await habit.save();
    res.status(201).json(habit);
  } catch (err) {
    console.error('createHabit error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getHabits = async (req, res) => {
  try {
    const weeklyGoalId = req.query.weeklyGoalId;
    const userId = req.user._id;

    let habitsList;
    if (weeklyGoalId) {
      habitsList = await habits.find({ weeklyGoalId, userId }).sort({ startTime: 1 });
    } else {
      habitsList = await habits.find({ userId }).sort({ startTime: 1 });
    }

    res.status(200).json(habitsList);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteHabitSeries = async (req, res) => {
  try {
    const { seriesId } = req.params;
    const result = await habits.deleteMany({ seriesId, userId: req.user._id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'No habits found for this series' });
    }
    res.status(200).json({ message: `Deleted ${result.deletedCount} habits in series` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteHabit = async (req, res) => {
  try {
    // Verify ownership before deleting
    const habit = await habits.findOne({ _id: req.params.id, userId: req.user._id });
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    await habits.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Habit successfully deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateHabitById = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ message: 'Request body is required' });
    }

    const { id } = req.params;

    // Verify ownership
    const habit = await habits.findOne({ _id: id, userId: req.user._id });
    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    Object.assign(habit, req.body);

    if (req.body.isDone === true) {
      const productivityPercentage = calculateProductivity(req.body.startTime, req.body.endTime, habit.plannedPeriodInMinutes);
      habit.productivity = parseFloat(productivityPercentage);
    } else if (req.body.isDone === false) {
      habit.productivity = 0;
    }

    const updatedHabit = await habit.save();
    res.status(200).json({ message: 'Habit updated successfully', habit: updatedHabit });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getProductivityRange = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const userId = req.user._id;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate required (YYYY-MM-DD)' });
    }

    const start = moment.utc(startDate, 'YYYY-MM-DD').startOf('day').toDate();
    const end   = moment.utc(endDate,   'YYYY-MM-DD').endOf('day').toDate();

    const habitsList = await habits.find({ userId, startTime: { $gte: start, $lte: end } });

    // Build full goal hierarchy: habit → weeklyGoal → monthlyGoal → Goal
    const wgIds = [...new Set(habitsList.map(h => h.weeklyGoalId?.toString()).filter(Boolean))];
    const wgList = await weeklyGoals.find({ _id: { $in: wgIds } }, { title: 1, monthlyGoalId: 1 });
    const wgMap  = Object.fromEntries(wgList.map(w => [w._id.toString(), { title: w.title, monthlyGoalId: w.monthlyGoalId?.toString() }]));

    const mgIds = [...new Set(wgList.map(w => w.monthlyGoalId?.toString()).filter(Boolean))];
    const mgList = await monthlyGoals.find({ _id: { $in: mgIds } }, { title: 1, goalId: 1 });
    const mgMap  = Object.fromEntries(mgList.map(m => [m._id.toString(), { title: m.title, goalId: m.goalId?.toString() }]));

    const goalIds = [...new Set(mgList.map(m => m.goalId?.toString()).filter(Boolean))];
    const goalList = await Goals.find({ _id: { $in: goalIds } }, { title: 1 });
    const goalMap  = Object.fromEntries(goalList.map(g => [g._id.toString(), g.title]));

    // Avg productivity includes ALL habits — undone contribute 0 to the average
    const calcStats = (list) => {
      const done = list.filter(h => h.isDone);
      const avgProd = list.length > 0
        ? Math.round((list.reduce((s, h) => s + (h.productivity || 0), 0) / list.length) * 10) / 10
        : 0;
      return {
        total: list.length,
        done: done.length,
        completionPct: list.length > 0 ? Math.round((done.length / list.length) * 100) : 0,
        avgProductivity: avgProd,
      };
    };

    // By date
    const byDateMap = {};
    habitsList.forEach(h => {
      const d = moment.utc(h.startTime).format('YYYY-MM-DD');
      (byDateMap[d] = byDateMap[d] || []).push(h);
    });
    const byDate = Object.entries(byDateMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, list]) => ({ date, ...calcStats(list) }));

    // By Goal — traverse full hierarchy to top-level goal title
    const byGoalMap = {};
    habitsList.forEach(h => {
      const wgId  = h.weeklyGoalId?.toString();
      const wg    = wgMap[wgId];
      const mgId  = wg?.monthlyGoalId;
      const mg    = mgMap[mgId];
      const gId   = mg?.goalId;
      const label = goalMap[gId] || mg?.title || wg?.title || 'Unknown';
      const key   = gId || mgId || wgId || 'unknown';
      if (!byGoalMap[key]) byGoalMap[key] = { goal: label, list: [] };
      byGoalMap[key].list.push(h);
    });
    const byGoal = Object.values(byGoalMap)
      .map(({ goal, list }) => ({ goal, ...calcStats(list) }))
      .sort((a, b) => b.avgProductivity - a.avgProductivity);

    // By Week — 7-day periods starting from startDate
    const startMoment = moment.utc(startDate, 'YYYY-MM-DD').startOf('day');
    const byWeekMap = {};
    habitsList.forEach(h => {
      const diff    = moment.utc(h.startTime).diff(startMoment, 'days');
      const weekNum = Math.floor(diff / 7) + 1;
      const wkStart = startMoment.clone().add((weekNum - 1) * 7, 'days');
      const wkEnd   = wkStart.clone().add(6, 'days');
      const key     = weekNum;
      const label   = `Week ${weekNum}  (${wkStart.format('DD MMM')} – ${wkEnd.format('DD MMM')})`;
      if (!byWeekMap[key]) byWeekMap[key] = { label, weekNum, list: [] };
      byWeekMap[key].list.push(h);
    });
    const byWeek = Object.values(byWeekMap)
      .sort((a, b) => a.weekNum - b.weekNum)
      .map(({ label, list }) => ({ week: label, ...calcStats(list) }));

    res.json({ overall: calcStats(habitsList), byDate, byGoal, byWeek });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getHabitsForUserWithinTimeRange = async (req, res) => {
  try {
    const userId = req.user._id;
    const date = req.query.date;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Invalid date format. Please provide a valid date in YYYY-MM-DD format.' });
    }

    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({ error: 'Invalid date. Please provide a valid date.' });
    }

    const startOfDayUTC = moment.utc(date, 'YYYY-MM-DD').startOf('day').toDate();
    const endOfDayUTC = moment.utc(date, 'YYYY-MM-DD').endOf('day').toDate();

    const habitsList = await habits.find({
      userId,
      startTime: { $gte: startOfDayUTC, $lte: endOfDayUTC },
    }).sort({ startTime: 1 });

    res.status(200).json(habitsList);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const calculateProductivity = (updatedStartTime, updatedEndTime, plannedPeriodInMinutes) => {
  if (!updatedStartTime || !updatedEndTime || !plannedPeriodInMinutes) {
    throw new Error('Updated start time, end time, and planned period are required for productivity calculation');
  }

  const updatedStart = new Date(updatedStartTime);
  const updatedEnd = new Date(updatedEndTime);
  const plannedPeriodInMs = plannedPeriodInMinutes * 60 * 1000;
  const updatedAvailableTime = updatedEnd - updatedStart;

  if (updatedAvailableTime <= 0 || plannedPeriodInMs <= 0) {
    throw new Error('Invalid time range: End time must be after start time and planned period must be positive');
  }

  const productivityPercentage = (updatedAvailableTime / plannedPeriodInMs) * 100;
  return Math.min(productivityPercentage, 100).toFixed(2);
};
