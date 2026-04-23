const express = require('express');
const router = express.Router();
const budgetController = require('../controllers/budgetController');
const authenticate = require('../middleware/authMiddleware');

router.post('/budgets', authenticate, budgetController.upsertBudget);
router.get('/budgets/vs-actual', authenticate, budgetController.getBudgetVsActual);
router.get('/budgets', authenticate, budgetController.getBudget);

module.exports = router;
