const Joi = require('joi');

const goalsValidationSchema = Joi.object({
  goal: Joi.string()
    .required()
    .messages({
      'any.required': 'Goal is required.',
    }),
  description: Joi.string()
    .required()
    .messages({
      'any.required': 'Description is required.',
    }),
  startDate: Joi.date()
    .required()
    .messages({
      'any.required': 'Start date is required.',
      'date.base': 'Start date must be a valid date.',
    }),
  targetDate: Joi.date()
    .required()
    .messages({
      'any.required': 'Target date is required.',
      'date.base': 'Target date must be a valid date.',
    }),
  choiceId: Joi.string() // Assuming choiceId is a string
    .required()
    .messages({
      'any.required': 'Choice ID is required.',
    }),
    status: Joi.string()
    .valid('ToDo', 'InProgress', 'Done')
    .optional()
    .messages({
      'any.only': 'Status must be one of [ToDo, InProgress, Done].',
    }),
  
});

module.exports = goalsValidationSchema;
