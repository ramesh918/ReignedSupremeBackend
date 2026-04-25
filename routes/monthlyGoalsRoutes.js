const express = require('express');
const router = express.Router();
const monthlyGoalsController = require('../controllers/monthlyGoalsController');
const authenticate = require("../middleware/authMiddleware")

// Route to create a new monthlyGoal
router.post('/monthlyGoals', authenticate, monthlyGoalsController.createMonthlyGoal);

// Route to bulk create monthly goals under a goal
router.post('/monthlyGoals/bulk', authenticate, monthlyGoalsController.bulkCreateMonthlyGoals);

// // Route to get all monthlyGoals
// // router.get('/goals', authenticate, goalsController.getChoiceGoals);
router.get('/monthlyGoals', authenticate, monthlyGoalsController.getMonthlyGoals);

// // Route to update a monthlyGoal by ID
router.put('/monthlyGoals/:id', authenticate, monthlyGoalsController.updateMonthlyGoalById);

// // Route to delete a monthlyGoal by ID
router.delete('/monthlyGoals/:id', authenticate, monthlyGoalsController.deleteMonthlyGoalById);

module.exports = router;

