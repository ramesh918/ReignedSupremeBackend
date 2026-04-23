const Joi = require('joi');

const monthlyGoalsValidationSchema = Joi.object({
  title: Joi.string()
    .required()
    .messages({
      'any.required': 'title is required.',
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
  goalId: Joi.string() // Assuming choiceId is a string
    .required()
    .messages({
      'any.required': 'Goal ID is required.',
    })
  
});

module.exports = monthlyGoalsValidationSchema;
