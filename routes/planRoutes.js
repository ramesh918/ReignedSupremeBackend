const express = require('express');
const router = express.Router();
const planController = require('../controllers/planController');
const authenticate = require('../middleware/authMiddleware');

// Initialize a 3-month plan under a goal (creates monthly goals + optional week slots)
router.post('/plan/init', authenticate, planController.initPlan);

// Get the full plan hierarchy for a goal (goal → months → weeks with progress)
router.get('/plan/:goalId', authenticate, planController.getPlan);

module.exports = router;
