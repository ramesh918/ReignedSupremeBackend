const weeklyGoals = require('../models/weeklyGoals');
const monthlyGoals = require('../models/monthlyGoals');
const habits = require('../models/habits');
const weeklyGoalsValidationSchema = require('../validations/weeklyGoalsValidation');
const mongoose = require('mongoose');

exports.createWeeklyGoal = async (req, res) => {
  try {
    const { error } = weeklyGoalsValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    // Verify the monthlyGoalId belongs to the authenticated user
    const monthlyGoalExists = await monthlyGoals.findOne({
      _id: req.body.monthlyGoalId,
      userId: req.user._id,
    });
    if (!monthlyGoalExists) return res.status(404).json({ error: 'Monthly goal not found' });

    req.body.userId = req.user._id;
    const weeklyGoal = new weeklyGoals(req.body);
    await weeklyGoal.save();
    res.status(201).json(weeklyGoal);
  } catch (err) {
    console.error('createWeeklyGoal error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getWeeklyGoals = async (req, res) => {
  try {
    const monthlyGoalId = req.query.monthlyGoalId;
    const userId = req.user._id;

    let weeklyGoalsList;

    if (!monthlyGoalId) {
      weeklyGoalsList = await weeklyGoals.find({ userId }).sort({ startDate: -1 });
    } else {
      const monthlyGoal = await monthlyGoals.findOne({ _id: monthlyGoalId, userId });
      if (!monthlyGoal) return res.status(404).json({ error: 'Monthly goal not found' });
      weeklyGoalsList = await weeklyGoals.find({ monthlyGoalId, userId }).sort({ startDate: -1 });
    }

    if (weeklyGoalsList.length === 0) return res.status(200).json([]);

    // Auto-mark expired weekly goals as Done
    const now = new Date();
    const expiredWeeklyIds = weeklyGoalsList
      .filter((w) => new Date(w.targetDate) < now && w.status !== 'Done')
      .map((w) => w._id);
    if (expiredWeeklyIds.length > 0) {
      await weeklyGoals.updateMany({ _id: { $in: expiredWeeklyIds } }, { $set: { status: 'Done' } });
      weeklyGoalsList.forEach((w) => { if (new Date(w.targetDate) < now) w.status = 'Done'; });
    }

    // Week productivity = avg(daily avg habit.productivity) across 7 days
    // Step 1: group habits by weeklyGoalId + day, compute daily avg productivity
    // Step 2: sum daily avgs per weekly goal, divide by 7
    const weeklyGoalIds = weeklyGoalsList.map((w) => w._id);
    const productivityAgg = await habits.aggregate([
      { $match: { weeklyGoalId: { $in: weeklyGoalIds } } },
      {
        $group: {
          _id: {
            weeklyGoalId: '$weeklyGoalId',
            day: { $dateToString: { format: '%Y-%m-%d', date: '$startTime' } },
          },
          dayAvg: { $avg: '$productivity' },
        },
      },
      {
        $group: {
          _id: '$_id.weeklyGoalId',
          sumDayAvg: { $sum: '$dayAvg' },
        },
      },
    ]);

    const prodMap = {};
    productivityAgg.forEach((p) => { prodMap[p._id.toString()] = p.sumDayAvg; });

    const result = weeklyGoalsList.map((w) => {
      const { productivity: _ignored, ...rest } = w.toObject();
      const pct = Math.min(100, Math.round((prodMap[w._id.toString()] || 0) / 7));
      return { ...rest, productivity: `${pct}%` };
    });

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateWeeklyGoalById = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (!updateData || Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: 'Request body is required' });
    }

    // Verify ownership
    const weeklyGoal = await weeklyGoals.findOne({ _id: id, userId: req.user._id });
    if (!weeklyGoal) return res.status(404).json({ error: 'Weekly goal not found' });

    // If monthlyGoalId is being updated, verify the new monthly goal belongs to this user
    if (updateData.monthlyGoalId && updateData.monthlyGoalId !== weeklyGoal.monthlyGoalId.toString()) {
      const newMonthlyGoal = await monthlyGoals.findOne({
        _id: updateData.monthlyGoalId,
        userId: req.user._id,
      });
      if (!newMonthlyGoal) return res.status(404).json({ error: 'Monthly goal not found' });
    }

    // Check for duplicate title in the same monthly goal
    if (updateData.title) {
      const existingWeeklyGoal = await weeklyGoals.findOne({
        _id: { $ne: id },
        title: updateData.title,
        monthlyGoalId: updateData.monthlyGoalId || weeklyGoal.monthlyGoalId,
      });
      if (existingWeeklyGoal) {
        return res.status(400).json({ error: 'A weekly goal with this title already exists for the monthly goal' });
      }
    }

    const updatedWeeklyGoal = await weeklyGoals.findByIdAndUpdate(id, updateData, { new: true });
    res.status(200).json({ message: 'Weekly goal updated successfully', weeklyGoal: updatedWeeklyGoal });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteWeeklyGoalById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    // Verify ownership
    const weeklyGoal = await weeklyGoals.findOne({ _id: id, userId });
    if (!weeklyGoal) return res.status(404).json({ error: 'Weekly goal not found' });

    // Cascade delete: weeklyGoal → habits
    await habits.deleteMany({ weeklyGoalId: id });
    await weeklyGoals.findByIdAndDelete(id);

    res.status(200).json({ message: 'Weekly goal deleted successfully', weeklyGoal });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.bulkCreateWeeklyGoals = async (req, res) => {
  try {
    const { weeklyGoals: items } = req.body;
    const userId = req.user._id;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'weeklyGoals array is required' });
    }

    // Verify all monthlyGoalIds belong to this user
    const monthlyIds = [...new Set(items.map((i) => i.monthlyGoalId))];
    const validMonthly = await monthlyGoals.find({ _id: { $in: monthlyIds }, userId });
    if (validMonthly.length !== monthlyIds.length) {
      return res.status(400).json({ error: 'One or more monthlyGoalIds are invalid or do not belong to you' });
    }

    const toInsert = items.map((item) => ({
      ...item,
      userId,
      status: item.status || 'ToDo',
    }));

    const created = await weeklyGoals.insertMany(toInsert);
    res.status(201).json({ message: `${created.length} weekly goals created`, weeklyGoals: created });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getWeeklyGoalProductivityByDate = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ error: 'Query parameter "date" is required' });
    }

    const userId = req.user._id;
    const moment = require('moment');

    // Calculate Monday–Sunday range using ISO week (Monday = start)
    const monday = moment(date).startOf('isoWeek');
    const sunday = moment(date).endOf('isoWeek');

    // Fetch all habits for this user within the week
    const weekHabits = await habits.find({
      userId: new mongoose.Types.ObjectId(userId),
      startTime: { $gte: monday.toDate(), $lte: sunday.toDate() },
    });

    // Build per-day productivity (Monday=0 … Sunday=6)
    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const dailyProductivity = [];

    for (let i = 0; i < 7; i++) {
      const dayStart = monday.clone().add(i, 'days').startOf('day');
      const dayEnd   = monday.clone().add(i, 'days').endOf('day');

      const dayHabits = weekHabits.filter((h) => {
        const t = moment(h.startTime);
        return t.isSameOrAfter(dayStart) && t.isSameOrBefore(dayEnd);
      });

      const doneHabits = dayHabits.filter((h) => h.isDone);

      const avgProductivity =
        dayHabits.length > 0
          ? dayHabits.reduce((sum, h) => sum + (h.productivity || 0), 0) / dayHabits.length
          : 0;

      dailyProductivity.push({
        date: dayStart.format('YYYY-MM-DD'),
        day: dayNames[i],
        productivity: parseFloat(avgProductivity.toFixed(2)),
        habitsCount: dayHabits.length,
        doneCount: doneHabits.length,
      });
    }

    // productiveDays = days where at least one habit was marked isDone
    const productiveDays = dailyProductivity.filter((d) => d.doneCount > 0).length;

    // Overall = average of all 7 daily values
    const overallProductivity =
      dailyProductivity.reduce((sum, d) => sum + d.productivity, 0) / 7;

    res.status(200).json({
      weekRange: { start: monday.format('YYYY-MM-DD'), end: sunday.format('YYYY-MM-DD') },
      dailyProductivity,
      productiveDays,
      overallProductivity: parseFloat(overallProductivity.toFixed(2)),
    });
  } catch (error) {
    console.error('getWeeklyGoalProductivityByDate error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
