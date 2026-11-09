const express = require('express');
const router = express.Router();
const ideaController = require('../controllers/ideaController');
const authenticate = require('../middleware/authMiddleware');

router.post('/ideas', authenticate, ideaController.createIdea);
router.get('/ideas/stats', authenticate, ideaController.getIdeaStats);
router.get('/ideas', authenticate, ideaController.getIdeas);
router.put('/ideas/:id', authenticate, ideaController.updateIdea);
router.delete('/ideas/:id', authenticate, ideaController.deleteIdea);

module.exports = router;
