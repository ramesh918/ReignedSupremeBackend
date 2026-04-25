const Joi = require('joi');

const stockValidationSchema = Joi.object({
  symbol: Joi.string().required(),
  companyName: Joi.string().required(),
  exchange: Joi.string().default('NSE'),
  quantity: Joi.number().positive().required(),
  buyPrice: Joi.number().positive().required(),
  buyDate: Joi.date().required(),
  sector: Joi.string().default('Other'),
  notes: Joi.string().allow('').default(''),
});

module.exports = stockValidationSchema;
