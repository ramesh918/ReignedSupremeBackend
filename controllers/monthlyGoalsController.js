const monthlyGoals = require('../models/monthlyGoals');
const weeklyGoals = require('../models/weeklyGoals');
const habits = require('../models/habits');
const goals = require('../models/Goals');
const monthlyGoalsValidationSchema = require('../validations/monthlyGoalsValidation');

exports.createMonthlyGoal = async (req, res) => {
  try {
    const { error } = monthlyGoalsValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    // Verify the goalId belongs to the authenticated user
    const goalExists = await goals.findOne({ _id: req.body.goalId, userId: req.user._id });
    if (!goalExists) return res.status(404).json({ error: 'Goal not found' });

    const existingMonthlyGoal = await monthlyGoals.findOne({
      title: req.body.title,
      goalId: req.body.goalId,
    });
    if (existingMonthlyGoal) {
      return res.status(409).json({ error: 'Monthly goal already exists', existingMonthlyGoal });
    }

    req.body.userId = req.user._id;
    const monthlyGoal = new monthlyGoals(req.body);
    await monthlyGoal.save();
    res.status(201).json(monthlyGoal);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getMonthlyGoals = async (req, res) => {
  try {
    const goalId = req.query.goalId;
    const userId = req.user._id;

    let monthlyGoalsList;
    if (!goalId) {
      monthlyGoalsList = await monthlyGoals.find({ userId }).sort({ startDate: -1 });
    } else {
      monthlyGoalsList = await monthlyGoals.find({ goalId, userId }).sort({ startDate: -1 });
    }

    if (monthlyGoalsList.length === 0) return res.status(200).json([]);

    // Auto-mark expired monthly goals as Done
    const now = new Date();
    const expiredMonthlyIds = monthlyGoalsList
      .filter((m) => new Date(m.targetDate) < now && m.status !== 'Done')
      .map((m) => m._id);
    if (expiredMonthlyIds.length > 0) {
      await monthlyGoals.updateMany({ _id: { $in: expiredMonthlyIds } }, { $set: { status: 'Done' } });
      monthlyGoalsList.forEach((m) => { if (new Date(m.targetDate) < now) m.status = 'Done'; });
    }

    // Step 1: collect all weeklyGoal IDs that belong to these monthly goals
    const monthlyGoalIds = monthlyGoalsList.map((m) => m._id);
    const weeklyGoalDocs = await weeklyGoals.find(
      { monthlyGoalId: { $in: monthlyGoalIds } }
    ).select('_id monthlyGoalId');

    const weeklyToMonthly = {};
    weeklyGoalDocs.forEach((w) => {
      weeklyToMonthly[w._id.toString()] = w.monthlyGoalId.toString();
    });
    const allWeeklyIds = weeklyGoalDocs.map((w) => w._id);

    // Month productivity = avg of its weekly productivities
    // Weekly productivity = avg(daily avg habit.productivity) across 7 days
    const weeklyProdMap = {};
    if (allWeeklyIds.length > 0) {
      const habitAgg = await habits.aggregate([
        { $match: { weeklyGoalId: { $in: allWeeklyIds } } },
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
      habitAgg.forEach((item) => {
        weeklyProdMap[item._id.toString()] = item.sumDayAvg / 7;
      });
    }

    // Average weekly productivities per monthly goal
    const monthlyProdMap = {};
    weeklyGoalDocs.forEach((w) => {
      const monthlyId = w.monthlyGoalId.toString();
      const weekProd = weeklyProdMap[w._id.toString()] || 0;
      if (!monthlyProdMap[monthlyId]) monthlyProdMap[monthlyId] = { sum: 0, count: 0 };
      monthlyProdMap[monthlyId].sum += weekProd;
      monthlyProdMap[monthlyId].count += 1;
    });

    const result = monthlyGoalsList.map((m) => {
      const { productivity: _ignored, ...rest } = m.toObject();
      const { sum = 0, count = 0 } = monthlyProdMap[m._id.toString()] || {};
      const pct = Math.min(100, Math.round(count > 0 ? sum / count : 0));
      return { ...rest, productivity: `${pct}%` };
    });

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateMonthlyGoalById = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (!updateData || Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: 'Request body is required' });
    }

    // Verify ownership
    const monthlyGoal = await monthlyGoals.findOne({ _id: id, userId: req.user._id });
    if (!monthlyGoal) return res.status(404).json({ error: 'Monthly goal not found' });

    // Check for duplicate title within the same goal
    const existingMonthlyGoal = await monthlyGoals.findOne({
      _id: { $ne: id },
      title: updateData.title,
      goalId: updateData.goalId || monthlyGoal.goalId,
    });
    if (existingMonthlyGoal) {
      return res.status(400).json({ error: `${updateData.title} monthly goal already exists` });
    }

    const updatedMonthlyGoal = await monthlyGoals.findByIdAndUpdate(id, updateData, { new: true });
    res.status(200).json({ message: 'Monthly goal updated successfully', monthlyGoal: updatedMonthlyGoal });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.bulkCreateMonthlyGoals = async (req, res) => {
  try {
    const { goalId, monthlyGoals: items } = req.body;
    const userId = req.user._id;

    if (!goalId) return res.status(400).json({ error: 'goalId is required' });
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'monthlyGoals array is required' });
    }

    const goal = await goals.findOne({ _id: goalId, userId });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    const toInsert = items.map((item) => ({
      ...item,
      goalId,
      userId,
      status: item.status || 'ToDo',
    }));

    const created = await monthlyGoals.insertMany(toInsert);
    res.status(201).json({ message: `${created.length} monthly goals created`, monthlyGoals: created });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteMonthlyGoalById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    // Verify ownership
    const monthlyGoal = await monthlyGoals.findOne({ _id: id, userId });
    if (!monthlyGoal) return res.status(404).json({ error: 'Monthly goal not found' });

    // Cascade delete: monthlyGoal → weeklyGoals → habits
    const weeklyIds = (await weeklyGoals.find({ monthlyGoalId: id }).select('_id')).map(w => w._id);
    if (weeklyIds.length > 0) {
      await habits.deleteMany({ weeklyGoalId: { $in: weeklyIds } });
      await weeklyGoals.deleteMany({ monthlyGoalId: id });
    }

    await monthlyGoals.findByIdAndDelete(id);
    res.status(200).json({ message: 'Monthly goal deleted successfully', monthlyGoal });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createNextMonthPlan = async (req, res) => {
  try {
    const { monthlyGoalId, startDate, habitCategory = 'important', productionCare = [], timezone = 'UTC' } = req.body;
    const userId = req.user._id;

    // Verify the monthly goal exists and belongs to the user
    const currentMonthlyGoal = await monthlyGoals.findOne({ _id: monthlyGoalId, userId });
    if (!currentMonthlyGoal) return res.status(404).json({ error: 'Monthly goal not found' });

    // Calculate target date (30 days from start date)
    const startD = new Date(startDate);
    const targetD = new Date(startD);
    targetD.setDate(targetD.getDate() + 30);

    // Create new monthly goal for next month
    const nextMonthlyGoal = new monthlyGoals({
      userId,
      goalId: currentMonthlyGoal.goalId,
      title: currentMonthlyGoal.title,
      description: currentMonthlyGoal.description,
      startDate: startD,
      targetDate: targetD,
      status: 'ToDo',
      productivity: 0,
    });
    await nextMonthlyGoal.save();

    // Get weekly goals from current month
    const currentWeeklyGoals = await weeklyGoals.find({ monthlyGoalId });

    // Map to store old weekly goal ID to new weekly goal ID
    const weeklyGoalMap = {};

    // Create new weekly goals for next month
    for (const weeklyGoal of currentWeeklyGoals) {
      const weeklyStartD = new Date(startDate);
      const dayOfWeek = new Date(weeklyGoal.startDate).getDay();
      weeklyStartD.setDate(weeklyStartD.getDate() + (dayOfWeek - weeklyStartD.getDay()));

      const weeklyTargetD = new Date(weeklyStartD);
      weeklyTargetD.setDate(weeklyTargetD.getDate() + 6);

      const newWeeklyGoal = new weeklyGoals({
        userId,
        monthlyGoalId: nextMonthlyGoal._id,
        title: weeklyGoal.title,
        description: weeklyGoal.description,
        startDate: weeklyStartD,
        targetDate: weeklyTargetD,
        status: 'ToDo',
        productivity: 0,
      });
      await newWeeklyGoal.save();

      weeklyGoalMap[weeklyGoal._id.toString()] = newWeeklyGoal._id;
    }

    // Ensure productionCare is an array
    const productionCareArray = Array.isArray(productionCare) ? productionCare : [];

    // Get all habits from current weekly goals and create new ones
    const currentHabits = await habits.find({
      weeklyGoalId: { $in: currentWeeklyGoals.map(w => w._id) }
    });

    for (const habit of currentHabits) {
      const oldWeeklyId = habit.weeklyGoalId.toString();
      const newWeeklyId = weeklyGoalMap[oldWeeklyId];

      if (newWeeklyId) {
        // Calculate new start time based on same day of week and time from original habit
        // Use timezone-aware moment for proper time handling
        const oldStartMoment = moment.tz(habit.startTime, timezone);
        const habitDayOfWeek = oldStartMoment.day();
        const habitHour = oldStartMoment.hour();
        const habitMinute = oldStartMoment.minute();
        const habitSecond = oldStartMoment.second();

        // Start from the first day of the new month in user's timezone
        const monthStartMoment = moment.tz(startDate, 'YYYY-MM-DD', timezone);
        const firstDayOfMonth = monthStartMoment.day();

        // Calculate how many days to add to get to the correct day of week
        let daysToAdd = habitDayOfWeek - firstDayOfMonth;
        if (daysToAdd < 0) {
          daysToAdd += 7;
        }

        // Create the new habit start time in user's timezone
        const habitStartMoment = monthStartMoment.clone().add(daysToAdd, 'days')
          .hour(habitHour).minute(habitMinute).second(habitSecond);
        const habitEndMoment = habitStartMoment.clone().add(habit.plannedPeriodInMinutes, 'minutes');

        const newHabit = new habits({
          userId,
          weeklyGoalId: newWeeklyId,
          title: habit.title,
          description: habit.description,
          location: habit.location,
          startTime: habitStartMoment.toDate(),
          endTime: habitEndMoment.toDate(),
          plannedPeriodInMinutes: habit.plannedPeriodInMinutes,
          isDone: false,
          productivity: 0,
          category: habitCategory,
          productionCare: productionCareArray,
        });
        await newHabit.save();
      }
    }

    res.status(201).json({
      message: 'Next month plan created successfully',
      monthlyGoal: nextMonthlyGoal,
      weeklyGoalsCount: Object.keys(weeklyGoalMap).length,
      habitsCount: currentHabits.length,
    });
  } catch (error) {
    console.error('createNextMonthPlan error:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.getProductionCareFromMonthlyGoal = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const monthlyGoal = await monthlyGoals.findOne({ _id: id, userId });
    if (!monthlyGoal) return res.status(404).json({ error: 'Monthly goal not found' });

    const weeklyGoalsList = await weeklyGoals.find({ monthlyGoalId: id }).select('_id');
    const weeklyIds = weeklyGoalsList.map(w => w._id);

    const habitsList = await habits.find({
      weeklyGoalId: { $in: weeklyIds }
    }).select('productionCare');

    console.log(`getProductionCareFromMonthlyGoal for ${id}:`);
    console.log(`  Found ${habitsList.length} habits`);
    if (habitsList.length > 0) {
      console.log(`  First habit productionCare:`, habitsList[0].productionCare);
    }

    const productionCareSet = new Set();
    habitsList.forEach((habit) => {
      if (habit.productionCare && Array.isArray(habit.productionCare)) {
        habit.productionCare.forEach((item) => {
          productionCareSet.add(item);
        });
      }
    });

    const result = Array.from(productionCareSet);
    console.log(`  Final productionCare result:`, result);

    res.status(200).json({ productionCare: result });
  } catch (error) {
    console.error('getProductionCareFromMonthlyGoal error:', error);
    res.status(500).json({ error: error.message });
  }
};
