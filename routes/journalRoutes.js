const express = require('express');
const router = express.Router();
const journalController = require('../controllers/journalController');
const authenticate = require('../middleware/authMiddleware');

router.post('/journal', authenticate, journalController.upsertJournal);
router.get('/journal', authenticate, journalController.getJournalsByMonth);
router.get('/journal/:date', authenticate, journalController.getJournalByDate);
router.delete('/journal/:id', authenticate, journalController.deleteJournal);

module.exports = router;
