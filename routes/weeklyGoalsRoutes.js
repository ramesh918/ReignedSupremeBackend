const express = require('express');
const router = express.Router();
const weeklyGoalsController = require('../controllers/weeklyGoalsController');
const authenticate = require('../middleware/authMiddleware');

router.post('/weeklyGoals', authenticate, weeklyGoalsController.createWeeklyGoal);

// Bulk create weekly goals (multiple at once, each with its own monthlyGoalId)
router.post('/weeklyGoals/bulk', authenticate, weeklyGoalsController.bulkCreateWeeklyGoals);
router.get('/weeklyGoals', authenticate, weeklyGoalsController.getWeeklyGoals);

// Static route must come before any parameterized routes
router.get('/weeklyGoals/productivity', authenticate, weeklyGoalsController.getWeeklyGoalProductivityByDate);

router.put('/weeklyGoals/:id', authenticate, weeklyGoalsController.updateWeeklyGoalById);
router.delete('/weeklyGoals/:id', authenticate, weeklyGoalsController.deleteWeeklyGoalById);

module.exports = router;
