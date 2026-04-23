const Stock = require('../models/Stock');
const stockValidationSchema = require('../validations/stockValidation');

exports.createStock = async (req, res) => {
  try {
    const { error, value } = stockValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const stock = new Stock({ ...value, userId: req.user._id });
    await stock.save();
    res.status(201).json(stock);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getStocks = async (req, res) => {
  try {
    const stocks = await Stock.find({ userId: req.user._id }).sort({ buyDate: -1 });
    res.status(200).json(stocks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateStock = async (req, res) => {
  try {
    const stock = await Stock.findOne({ _id: req.params.id, userId: req.user._id });
    if (!stock) return res.status(404).json({ message: 'Stock not found' });

    Object.assign(stock, req.body);
    await stock.save();
    res.status(200).json(stock);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteStock = async (req, res) => {
  try {
    const stock = await Stock.findOne({ _id: req.params.id, userId: req.user._id });
    if (!stock) return res.status(404).json({ message: 'Stock not found' });

    await Stock.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Stock deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
