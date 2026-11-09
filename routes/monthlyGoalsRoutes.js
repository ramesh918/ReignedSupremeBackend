const express = require('express');
const router = express.Router();
const monthlyGoalsController = require('../controllers/monthlyGoalsController');
const authenticate = require("../middleware/authMiddleware")

// Route to create a new monthlyGoal
router.post('/monthlyGoals', authenticate, monthlyGoalsController.createMonthlyGoal);

// Route to bulk create monthly goals under a goal
router.post('/monthlyGoals/bulk', authenticate, monthlyGoalsController.bulkCreateMonthlyGoals);

// Route to create next month plan (must come before :id routes)
router.post('/monthlyGoals/next-month-plan', authenticate, monthlyGoalsController.createNextMonthPlan);

// Route to get production care from a monthly goal (must come before :id routes)
router.get('/monthlyGoals/:id/production-care', authenticate, monthlyGoalsController.getProductionCareFromMonthlyGoal);

// // Route to get all monthlyGoals
// // router.get('/goals', authenticate, goalsController.getChoiceGoals);
router.get('/monthlyGoals', authenticate, monthlyGoalsController.getMonthlyGoals);

// // Route to update a monthlyGoal by ID
router.put('/monthlyGoals/:id', authenticate, monthlyGoalsController.updateMonthlyGoalById);

// // Route to delete a monthlyGoal by ID
router.delete('/monthlyGoals/:id', authenticate, monthlyGoalsController.deleteMonthlyGoalById);

module.exports = router;

