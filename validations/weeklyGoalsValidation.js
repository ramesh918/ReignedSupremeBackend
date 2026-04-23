const Joi = require('joi');

const weeklyGoalsValidationSchema = Joi.object({
  title: Joi.string()
    .min(3)
    .max(100)
    .required()
    .messages({
      'string.base': 'Title should be a string',
      'string.empty': 'Title cannot be empty',
      'string.min': 'Title should have at least {#limit} characters',
      'string.max': 'Title should not exceed {#limit} characters',
      'any.required': 'Title is required'
    }),

  description: Joi.string()
    .min(10)
    .max(500)
    .required()
    .messages({
      'string.base': 'Description should be a string',
      'string.empty': 'Description cannot be empty',
      'string.min': 'Description should have at least {#limit} characters',
      'string.max': 'Description should not exceed {#limit} characters',
      'any.required': 'Description is required'
    }),

  startDate: Joi.date()
    .required()
    .messages({
      'date.base': 'Start date must be a valid date',
      'any.required': 'Start date is required'
    }),

  targetDate: Joi.date()
    .greater(Joi.ref('startDate'))
    .required()
    .messages({
      'date.base': 'Target date must be a valid date',
      'date.greater': 'Target date must be after start date',
      'any.required': 'Target date is required'
    }),

//   status: Joi.string()
//     .valid('ToDo', 'InProgress', 'Done')
//     .default('ToDo')
//     .messages({
//       'string.base': 'Status should be a string',
//       'any.only': 'Status must be one of ToDo, InProgress, or Done'
//     }),

  monthlyGoalId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.base': 'Monthly goal ID should be a string',
      'string.pattern.base': 'Monthly goal ID must be a valid ObjectId',
      'any.required': 'Monthly goal ID is required'
    }),

  // userId is not included here as it should come from the authenticated user
});

module.exports = weeklyGoalsValidationSchema;