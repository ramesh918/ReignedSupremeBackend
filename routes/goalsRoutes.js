const express = require('express');
const router = express.Router();
const goalsController = require('../controllers/goalsController');
const authenticate = require("../middleware/authMiddleware")

// Route to create a new choice
router.post('/goals', authenticate, goalsController.createGoal);

// Route to get all choiceGoals
// router.get('/goals', authenticate, goalsController.getChoiceGoals);
router.get('/goals', authenticate, goalsController.getChoiceGoals);

// Route to update a goal by ID
router.put('/goals/:id', authenticate, goalsController.updateGoalById);

// Route to delete a goal by ID
router.delete('/goals/:id', authenticate, goalsController.deleteGoalById);

module.exports = router;
