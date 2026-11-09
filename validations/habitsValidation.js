const Joi = require('joi');

const habitsValidationSchema = Joi.object({
  weeklyGoalId: Joi.string()
    .required()
    .messages({ 'any.required': 'Weekly goal ID is required.' }),

  title: Joi.string()
    .required()
    .messages({ 'any.required': 'Title is required.' }),

  description: Joi.string()
    .required()
    .messages({ 'any.required': 'Description is required.' }),

  plannedPeriodInMinutes: Joi.number()
    .required()
    .messages({
      'any.required': 'Planned period in minutes is required.',
      'number.base': 'Planned period in minutes must be a number.',
    }),

  startTime: Joi.date()
    .required()
    .messages({
      'any.required': 'Start time is required.',
      'date.base': 'Start time must be a valid date.',
    }),

  endTime: Joi.date()
    .required()
    .messages({
      'any.required': 'End time is required.',
      'date.base': 'End time must be a valid date.',
    }),

  location: Joi.string()
    .required()
    .messages({ 'any.required': 'Location is required.' }),

  // isDone is managed by the server — not required from the client on creation
  isDone: Joi.boolean().optional(),

  productionCare: Joi.array()
    .items(Joi.string())
    .optional()
    .messages({
      'array.base': 'Production care must be an array of strings.',
    }),
});

module.exports = habitsValidationSchema;
