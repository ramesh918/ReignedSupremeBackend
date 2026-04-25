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

    if (!choiceId) {
      const allGoals = await goals.find({ userId }).sort({ startDate: -1 });
      return res.status(200).json(allGoals);
    }

    const choiceGoals = await goals.find({ choiceId, userId }).sort({ startDate: -1 });
    res.status(200).json(choiceGoals);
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
