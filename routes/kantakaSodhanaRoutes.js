const express = require('express');
const router = express.Router();
const kantakaSodhanaController = require('../controllers/kantakaSodhanaController');
const authenticate = require('../middleware/authMiddleware');

router.post('/kantaka-sodhana', authenticate, kantakaSodhanaController.upsertEntry);
router.get('/kantaka-sodhana', authenticate, kantakaSodhanaController.getEntriesByMonth);
router.get('/kantaka-sodhana/:date', authenticate, kantakaSodhanaController.getEntryByDate);
router.delete('/kantaka-sodhana/:id', authenticate, kantakaSodhanaController.deleteEntry);

module.exports = router;
