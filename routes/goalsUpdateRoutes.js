const express = require('express');
const router = express.Router();
const goalsController = require('../controllers/goalsUpdateController');
const authenticate = require("../middleware/authMiddleware")

// Route to create a new choice
router.post('/goalsUpdate', authenticate, goalsController.createGoalUpdte);

// Route to get all choiceGoals
// router.get('/goals', authenticate, goalsController.getChoiceGoals);
router.get('/goalsUpdate/:goalId', authenticate, goalsController.getGoalsUpdates);

// Route to delete a goal by ID
router.delete('/goalsUpdate/:id', authenticate, goalsController.deleteGoalsUpdte);

module.exports = router;
