const express = require('express');
const router = express.Router();
const c = require('../controllers/budgetController');
const auth = require('../middleware/authMiddleware');

router.get('/budgets', auth, c.getBudget);
router.post('/budgets/items', auth, c.addItem);
router.put('/budgets/items/:itemId', auth, c.updateItem);
router.delete('/budgets/items/:itemId', auth, c.deleteItem);
router.put('/budgets/income', auth, c.updateIncome);
router.post('/budgets/copy-from', auth, c.copyFrom);

module.exports = router;
