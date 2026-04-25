const weeklyGoals = require('../models/weeklyGoals');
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

    const startOfDayIST = moment.tz(date, 'YYYY-MM-DD', 'Asia/Kolkata').startOf('day').toDate();
    const endOfDayIST = moment.tz(date, 'YYYY-MM-DD', 'Asia/Kolkata').endOf('day').toDate();

    const habitsList = await habits.find({
      userId,
      startTime: { $gte: startOfDayIST, $lte: endOfDayIST },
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
