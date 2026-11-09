const express = require('express');
const router = express.Router();
const threatController = require('../controllers/threatController');
const authenticate = require('../middleware/authMiddleware');

router.post('/threats', authenticate, threatController.createThreat);
router.get('/threats/stats', authenticate, threatController.getThreatStats);
router.get('/threats', authenticate, threatController.getThreats);
router.put('/threats/:id', authenticate, threatController.updateThreat);
router.delete('/threats/:id', authenticate, threatController.deleteThreat);

module.exports = router;
