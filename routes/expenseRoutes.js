const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const authenticate = require('../middleware/authMiddleware');

router.post('/expenses', authenticate, expenseController.createExpense);
router.get('/expenses/summary', authenticate, expenseController.getExpenseSummary);
router.get('/expenses', authenticate, expenseController.getExpenses);
router.put('/expenses/:id', authenticate, expenseController.updateExpense);
router.delete('/expenses/:id', authenticate, expenseController.deleteExpense);

module.exports = router;
