const Budget = require('../models/Budget');
const mongoose = require('mongoose');

exports.getBudget = async (req, res) => {
  try {
    const { month } = req.query;
    if (!month) return res.status(400).json({ error: 'month required (YYYY-MM)' });
    const budget = await Budget.findOne({ userId: req.user._id, month });
    res.json(budget || { month, items: [], income: [], salary: 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.addItem = async (req, res) => {
  try {
    const { month, name, category, expectedAmount, actualAmount, status, remarks } = req.body;
    if (!month || !name) return res.status(400).json({ error: 'month and name are required' });
    const budget = await Budget.findOneAndUpdate(
      { userId: req.user._id, month },
      {
        $push: {
          items: {
            name,
            category: category || 'other',
            expectedAmount: +expectedAmount || 0,
            actualAmount: +actualAmount || 0,
            status: status || 'not_done',
            remarks: remarks || '',
          },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(budget);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { month, name, category, expectedAmount, actualAmount, status, remarks } = req.body;
    if (!month) return res.status(400).json({ error: 'month required' });
    const budget = await Budget.findOneAndUpdate(
      { userId: req.user._id, month, 'items._id': new mongoose.Types.ObjectId(itemId) },
      {
        $set: {
          'items.$.name':           name,
          'items.$.category':       category || 'other',
          'items.$.expectedAmount': +expectedAmount || 0,
          'items.$.actualAmount':   +actualAmount || 0,
          'items.$.status':         status || 'not_done',
          'items.$.remarks':        remarks || '',
        },
      },
      { new: true }
    );
    if (!budget) return res.status(404).json({ error: 'Item not found' });
    res.json(budget);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { month } = req.query;
    if (!month) return res.status(400).json({ error: 'month query param required' });
    const budget = await Budget.findOneAndUpdate(
      { userId: req.user._id, month },
      { $pull: { items: { _id: new mongoose.Types.ObjectId(itemId) } } },
      { new: true }
    );
    if (!budget) return res.status(404).json({ error: 'Budget not found' });
    res.json(budget);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateIncome = async (req, res) => {
  try {
    const { month, income, salary } = req.body;
    if (!month) return res.status(400).json({ error: 'month required' });
    const budget = await Budget.findOneAndUpdate(
      { userId: req.user._id, month },
      { income: income || [], salary: +salary || 0 },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(budget);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.copyFrom = async (req, res) => {
  try {
    const { fromMonth, toMonth } = req.body;
    if (!fromMonth || !toMonth) return res.status(400).json({ error: 'fromMonth and toMonth required' });
    const source = await Budget.findOne({ userId: req.user._id, month: fromMonth });
    if (!source) return res.status(404).json({ error: `No budget found for ${fromMonth}` });
    const copiedItems = source.items.map((item) => ({
      name: item.name,
      category: item.category,
      expectedAmount: item.expectedAmount,
      actualAmount: 0,
      status: 'not_done',
      remarks: item.remarks,
    }));
    const copiedIncome = source.income.map((inc) => ({ name: inc.name, amount: 0 }));
    const target = await Budget.findOneAndUpdate(
      { userId: req.user._id, month: toMonth },
      { items: copiedItems, income: copiedIncome, salary: source.salary },
      { upsert: true, new: true }
    );
    res.json(target);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
