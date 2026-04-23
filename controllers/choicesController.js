const choicesModel = require('../models/choices');
const goals = require('../models/Goals');
const monthlyGoals = require('../models/monthlyGoals');
const weeklyGoals = require('../models/weeklyGoals');
const habits = require('../models/habits');
const goalsUpdates = require('../models/goalsUpdates');
const choicesValidationSchema = require('../validations/choicesValidation');

exports.createChoice = async (req, res) => {
  try {
    const { error } = choicesValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const existingChoice = await choicesModel.findOne({ become: req.body.become, userId: req.user._id });
    if (existingChoice) {
      return res.status(400).json({ error: 'The specified choice already exists.' });
    }

    req.body.userId = req.user._id;
    const newChoice = new choicesModel(req.body);
    await newChoice.save();
    res.status(201).json({ message: 'Choice created successfully', choice: newChoice });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUserChoices = async (req, res) => {
  try {
    const userChoices = await choicesModel.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(userChoices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateChoiceById = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Verify ownership
    const choice = await choicesModel.findOne({ _id: id, userId: req.user._id });
    if (!choice) return res.status(404).json({ error: 'Choice not found' });

    // Check for duplicate name for this user (excluding current)
    const existingChoice = await choicesModel.findOne({
      _id: { $ne: id },
      become: updateData.become,
      userId: req.user._id,
    });
    if (existingChoice) {
      return res.status(400).json({ error: `${updateData.become} choice already exists` });
    }

    const updatedChoice = await choicesModel.findByIdAndUpdate(id, updateData, { new: true });
    res.status(200).json({ message: 'Choice updated successfully', choice: updatedChoice });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteChoiceById = async (req, res) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const choice = await choicesModel.findOne({ _id: id, userId: req.user._id });
    if (!choice) return res.status(404).json({ error: 'Choice not found' });

    // Cascade delete: choice → goals → monthlyGoals → weeklyGoals → habits + goalsUpdates
    const goalIds = (await goals.find({ choiceId: id }).select('_id')).map(g => g._id);
    if (goalIds.length > 0) {
      const monthlyIds = (await monthlyGoals.find({ goalId: { $in: goalIds } }).select('_id')).map(m => m._id);
      if (monthlyIds.length > 0) {
        const weeklyIds = (await weeklyGoals.find({ monthlyGoalId: { $in: monthlyIds } }).select('_id')).map(w => w._id);
        if (weeklyIds.length > 0) {
          await habits.deleteMany({ weeklyGoalId: { $in: weeklyIds } });
        }
        await weeklyGoals.deleteMany({ monthlyGoalId: { $in: monthlyIds } });
      }
      await monthlyGoals.deleteMany({ goalId: { $in: goalIds } });
      await goalsUpdates.deleteMany({ goalId: { $in: goalIds } });
      await goals.deleteMany({ choiceId: id });
    }

    await choicesModel.findByIdAndDelete(id);
    res.status(200).json({ message: 'Choice deleted successfully', choice });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
