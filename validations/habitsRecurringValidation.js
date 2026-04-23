const Joi = require('joi');

const habitsRecurrningValidationSchema = Joi.object({
  weeklyGoalId: Joi.string().required(),
  title: Joi.string().required(),
  description: Joi.string().required(),
  plannedPeriodInMinutes: Joi.number().required(),
  startTime: Joi.date().required(), // Specific time of the day
  endTime: Joi.date().required(),   // Specific time of the day
  startDate: Joi.date().required(), // Start date for the recurrence
  endDate: Joi.date().required(),   // End date for the recurrence
  location: Joi.string().required(),
  recurrenceType: Joi.string().valid('daily', 'alternate', 'mondayToFriday', 'sundays').required()
});

module.exports = habitsRecurrningValidationSchema;