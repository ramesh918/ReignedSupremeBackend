const express = require('express');
const router = express.Router();
const learningController = require('../controllers/learningController');
const authenticate = require('../middleware/authMiddleware');

router.post('/learning', authenticate, learningController.createLearning);
router.get('/learning/stats', authenticate, learningController.getLearningStats);
router.get('/learning', authenticate, learningController.getLearnings);
router.put('/learning/:id', authenticate, learningController.updateLearning);
router.delete('/learning/:id', authenticate, learningController.deleteLearning);

module.exports = router;
