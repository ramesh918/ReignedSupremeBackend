const Habits = require('../models/habits');
const weeklyGoals = require('../models/weeklyGoals');
const moment = require('moment');
const { randomUUID } = require('crypto');
const habitValidationSchema = require('../validations/habitsRecurringValidation');

const createRecurringHabits = async (req, res) => {
  try {
    const { error, value } = habitValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const { startTime, endTime, startDate, endDate, recurrenceType, ...rest } = value;

    // Verify the weeklyGoalId belongs to the authenticated user
    const weeklyGoal = await weeklyGoals.findOne({ _id: rest.weeklyGoalId, userId: req.user._id });
    if (!weeklyGoal) return res.status(404).json({ error: 'Weekly goal not found' });

    if (moment(endDate).isBefore(startDate)) {
      return res.status(400).json({ error: 'endDate must be greater than or equal to startDate' });
    }

    if (moment(endDate).diff(moment(startDate), 'days') > 90) {
      return res.status(400).json({ error: 'Date range cannot exceed 90 days' });
    }

    const startTimeOfDay = moment(startTime).format('HH:mm:ss');
    const endTimeOfDay = moment(endTime).format('HH:mm:ss');

    const seriesId = randomUUID();
    let currentDate = moment(startDate).startOf('day');
    const endRecurrenceDate = moment(endDate).endOf('day');
    const habitsToCreate = [];

    while (currentDate.isBefore(endRecurrenceDate) || currentDate.isSame(endRecurrenceDate, 'day')) {
      const dayOfWeek = currentDate.day();

      if (
        recurrenceType === 'daily' ||
        (recurrenceType === 'alternate' && currentDate.diff(moment(startDate), 'days') % 2 === 0) ||
        (recurrenceType === 'mondayToFriday' && dayOfWeek >= 1 && dayOfWeek <= 5) ||
        (recurrenceType === 'sundays' && dayOfWeek === 0)
      ) {
        const habitStartTime = moment(currentDate.format('YYYY-MM-DD') + 'T' + startTimeOfDay);
        const habitEndTime = moment(currentDate.format('YYYY-MM-DD') + 'T' + endTimeOfDay);

        habitsToCreate.push({
          ...rest,
          startTime: new Date(habitStartTime),
          endTime: new Date(habitEndTime),
          userId: req.user._id,
          isDone: false,
          productivity: 0,
          seriesId,
        });
      }

      currentDate.add(1, 'day');
    }

    if (habitsToCreate.length === 0) {
      return res.status(400).json({ message: 'No habits created for the given recurrence type' });
    }

    // Check for overlaps with existing habits within the date range
    const rangeStart = moment(startDate).startOf('day').toDate();
    const rangeEnd = moment(endDate).endOf('day').toDate();

    const existingHabitsInRange = await Habits.find({
      userId: req.user._id,
      startTime: { $gte: rangeStart, $lte: rangeEnd },
    });

    if (existingHabitsInRange.length > 0) {
      const hasOverlap = existingHabitsInRange.some(existing =>
        habitsToCreate.some(h =>
          new Date(existing.startTime) < new Date(h.endTime) &&
          new Date(existing.endTime) > new Date(h.startTime)
        )
      );

      if (hasOverlap) {
        return res.status(409).json({ error: 'One or more recurring habits overlap with existing habits' });
      }
    }

    const createdHabits = await Habits.insertMany(habitsToCreate);
    res.status(201).json({ message: 'Habits created successfully', habits: createdHabits });
  } catch (error) {
    console.error('createRecurringHabits error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = { createRecurringHabits };
