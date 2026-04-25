const Joi = require('joi');

const CATEGORIES = ['Food', 'Transport', 'Entertainment', 'Health', 'Shopping', 'Bills', 'Other'];

const expenseValidationSchema = Joi.object({
  amount: Joi.number().positive().required(),
  category: Joi.string().valid(...CATEGORIES).required(),
  description: Joi.string().required(),
  date: Joi.date().required(),
});

module.exports = expenseValidationSchema;
