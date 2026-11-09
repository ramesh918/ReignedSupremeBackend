const express = require('express');
const router = express.Router();
const patternController = require('../controllers/patternController');
const authenticate = require('../middleware/authMiddleware');

router.post('/patterns', authenticate, patternController.createPattern);
router.get('/patterns/stats', authenticate, patternController.getPatternStats);
router.get('/patterns', authenticate, patternController.getPatterns);
router.put('/patterns/:id', authenticate, patternController.updatePattern);
router.delete('/patterns/:id', authenticate, patternController.deletePattern);

module.exports = router;
