const Joi = require('joi');

// Validation schema for choices
const choicesValidationSchema = Joi.object({
  become: Joi.string().trim().min(1).max(100).required(),

});

module.exports = choicesValidationSchema;
