const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const authenticate = require('../middleware/authMiddleware');

router.post('/contacts', authenticate, contactController.createContact);
router.get('/contacts/follow-ups', authenticate, contactController.getFollowUps);
router.get('/contacts', authenticate, contactController.getContacts);
router.put('/contacts/:id', authenticate, contactController.updateContact);
router.delete('/contacts/:id', authenticate, contactController.deleteContact);

module.exports = router;
