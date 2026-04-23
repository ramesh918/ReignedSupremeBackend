const Joi = require('joi');

const observationValidationSchema = Joi.object({

  observation: Joi.string()
    .required()
    .min(10)
    .max(1000)
    .messages({
      'any.required': 'Observation is required.',
      'string.min': 'Observation must be at least 10 characters long.',
      'string.max': 'Observation must be at most 1000 characters long.',
    }),
  actionPlan: Joi.array()
    .items(Joi.string().required())
    .min(1)
    .required()
    .messages({
      'any.required': 'Action plan is required.',
      'array.min': 'Action plan must contain at least one item.',
    }),
});

module.exports = observationValidationSchema;
