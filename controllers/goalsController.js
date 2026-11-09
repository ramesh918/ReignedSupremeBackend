const goals = require('../models/Goals');
const monthlyGoals = require('../models/monthlyGoals');
const weeklyGoals = require('../models/weeklyGoals');
const habits = require('../models/habits');
const goalsUpdates = require('../models/goalsUpdates');
const Choice = require('../models/choices');
const goalsValidationSchema = require('../validations/goalsValidation');

exports.createGoal = async (req, res) => {
  try {
    const { error } = goalsValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    // Verify choiceId belongs to the authenticated user
    const choice = await Choice.findOne({ _id: req.body.choiceId, userId: req.user._id });
    if (!choice) return res.status(400).json({ error: '"choiceId" is not valid' });

    const existingGoal = await goals.findOne({
      goal: req.body.goal,
      choiceId: req.body.choiceId,
      userId: req.user._id,
    });
    if (existingGoal) {
      return res.status(400).json({ error: 'Goal with same title already exists', existingGoal });
    }

    req.body.userId = req.user._id;
    const goal = new goals(req.body);
    await goal.save();
    res.status(201).json(goal);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getChoiceGoals = async (req, res) => {
  try {
    const choiceId = req.query.choiceId;
    const userId = req.user._id;

    let goalsList;
    if (!choiceId) {
      goalsList = await goals.find({ userId }).sort({ startDate: -1 });
    } else {
      goalsList = await goals.find({ choiceId, userId }).sort({ startDate: -1 });
    }

    if (goalsList.length === 0) return res.status(200).json([]);

    // Step 1: monthly goals for these goals
    const goalIds = goalsList.map((g) => g._id);
    const monthlyGoalDocs = await monthlyGoals.find(
      { goalId: { $in: goalIds } }
    ).select('_id goalId');

    const monthlyToGoal = {};
    monthlyGoalDocs.forEach((m) => {
      monthlyToGoal[m._id.toString()] = m.goalId.toString();
    });
    const allMonthlyIds = monthlyGoalDocs.map((m) => m._id);

    // Step 2: weekly goals for those monthly goals
    const weeklyGoalDocs = await weeklyGoals.find(
      { monthlyGoalId: { $in: allMonthlyIds } }
    ).select('_id monthlyGoalId');

    const weeklyToMonthly = {};
    weeklyGoalDocs.forEach((w) => {
      weeklyToMonthly[w._id.toString()] = w.monthlyGoalId.toString();
    });
    const allWeeklyIds = weeklyGoalDocs.map((w) => w._id);

    // Goal productivity = avg of its monthly productivities
    // Monthly productivity = avg of its weekly productivities
    // Weekly productivity = avg(daily avg habit.productivity) across 7 days

    // Step 3a: compute weekly productivity from habits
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

    // Step 3b: average weekly productivities per monthly goal
    const monthlyProdMap = {};
    weeklyGoalDocs.forEach((w) => {
      const monthlyId = weeklyToMonthly[w._id.toString()];
      const weekProd = weeklyProdMap[w._id.toString()] || 0;
      if (!monthlyProdMap[monthlyId]) monthlyProdMap[monthlyId] = { sum: 0, count: 0 };
      monthlyProdMap[monthlyId].sum += weekProd;
      monthlyProdMap[monthlyId].count += 1;
    });

    // Step 3c: average monthly productivities per goal
    const goalProdMap = {};
    monthlyGoalDocs.forEach((m) => {
      const gId = monthlyToGoal[m._id.toString()];
      const { sum = 0, count = 0 } = monthlyProdMap[m._id.toString()] || {};
      const monthProd = count > 0 ? sum / count : 0;
      if (!goalProdMap[gId]) goalProdMap[gId] = { sum: 0, count: 0 };
      goalProdMap[gId].sum += monthProd;
      goalProdMap[gId].count += 1;
    });

    const result = goalsList.map((g) => {
      const { productivity: _ignored, ...rest } = g.toObject();
      const { sum = 0, count = 0 } = goalProdMap[g._id.toString()] || {};
      const pct = Math.min(100, Math.round(count > 0 ? sum / count : 0));
      return { ...rest, productivity: `${pct}%` };
    });

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateGoalById = async (req, res) => {
  try {
    const { error } = goalsValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const goalId = req.params.id;
    const userId = req.user._id;

    // Verify ownership
    const goalToUpdate = await goals.findOne({ _id: goalId, userId });
    if (!goalToUpdate) return res.status(404).json({ error: 'Goal not found' });

    // Verify the choiceId belongs to this user
    const choice = await Choice.findOne({ _id: req.body.choiceId, userId });
    if (!choice) return res.status(400).json({ error: '"choiceId" is not valid' });

    // Check for duplicate title within the same choice
    const existingGoal = await goals.findOne({
      _id: { $ne: goalId },
      goal: req.body.goal,
      choiceId: req.body.choiceId,
      userId,
    });
    if (existingGoal) {
      return res.status(400).json({ error: `${req.body.goal} already exists` });
    }

    Object.assign(goalToUpdate, req.body);
    const updatedGoal = await goalToUpdate.save();
    res.status(200).json({ message: 'Goal updated successfully', goal: updatedGoal });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteGoalById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    // Verify ownership
    const goal = await goals.findOne({ _id: id, userId });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    // Cascade delete: goal → monthlyGoals → weeklyGoals → habits + goalsUpdates
    const monthlyIds = (await monthlyGoals.find({ goalId: id }).select('_id')).map(m => m._id);
    if (monthlyIds.length > 0) {
      const weeklyIds = (await weeklyGoals.find({ monthlyGoalId: { $in: monthlyIds } }).select('_id')).map(w => w._id);
      if (weeklyIds.length > 0) {
        await habits.deleteMany({ weeklyGoalId: { $in: weeklyIds } });
      }
      await weeklyGoals.deleteMany({ monthlyGoalId: { $in: monthlyIds } });
    }
    await monthlyGoals.deleteMany({ goalId: id });
    await goalsUpdates.deleteMany({ goalId: id });
    await goals.findByIdAndDelete(id);

    res.status(200).json({ message: 'Goal deleted successfully', goal });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
