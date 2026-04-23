const goalsUpdates = require('../models/goalsUpdates');
const goal = require('../models/Goals');
const goalsUpdateValidationSchema = require('../validations/goalsUpdateValidation');

exports.createGoalUpdte = async (req, res) => {
  try {
    const { error } = goalsUpdateValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    // Verify the goalId belongs to the authenticated user
    const isGoalExisted = await goal.findOne({ _id: req.body.goalId, userId: req.user._id });
    if (!isGoalExisted) {
      return res.status(400).json({ error: `${req.body.goalId} is not valid` });
    }

    req.body.userId = req.user._id;
    const goalUpdate = new goalsUpdates(req.body);
    await goalUpdate.save();
    res.status(201).json(goalUpdate);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getGoalsUpdates = async (req, res) => {
  try {
    const goalId = req.params.goalId;
    const userId = req.user._id;

    if (!goalId) {
      return res.status(400).json({ error: 'goalId is required' });
    }

    const allGoalUpdates = await goalsUpdates.find({ userId, goalId }).sort({ date: -1 });
    res.status(200).json(allGoalUpdates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteGoalsUpdte = async (req, res) => {
  try {
    // Verify ownership before deleting
    const deletedGoal = await goalsUpdates.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deletedGoal) return res.status(404).json({ error: 'Goal update not found' });
    res.status(200).json({ message: 'Goal update deleted successfully', goal: deletedGoal });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
