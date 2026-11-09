const Joi = require('joi');

const observationValidationSchema = Joi.object({
  observation: Joi.string().required().min(3).max(500).messages({
    'any.required': 'Observation is required.',
    'string.min': 'Observation must be at least 3 characters long.',
    'string.max': 'Observation must be at most 500 characters long.',
  }),
  category: Joi.string()
    .valid('suffering_comes', 'suffering_goes', 'happiness_comes', 'happiness_goes')
    .required()
    .messages({
      'any.required': 'Category is required.',
      'any.only': 'Category must be one of the 4 types.',
    }),
});

module.exports = observationValidationSchema;
