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

    if (!goalId) {
      const allMonthlyGoals = await monthlyGoals.find({ userId }).sort({ startDate: -1 });
      return res.status(200).json(allMonthlyGoals);
    }

    const monthlyGoalsByGoal = await monthlyGoals.find({ goalId, userId }).sort({ startDate: -1 });
    res.status(200).json(monthlyGoalsByGoal);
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
