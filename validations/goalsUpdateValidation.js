const Joi = require('joi');


const goalsUpdateValidationSchema = Joi.object({
  update: Joi.string()
    .required()
    .messages({
      'any.required': 'Goal is required.',
    }),
  
  date: Joi.date()
    .required()
    .messages({
      'any.required': 'Start date is required.',
      'date.base': 'Start date must be a valid date.',
    }),
  goalId: Joi.string() // Assuming choiceId is a string
    .required()
    .messages({
      'any.required': 'Choice ID is required.',
    }),
});

module.exports = goalsUpdateValidationSchema;
