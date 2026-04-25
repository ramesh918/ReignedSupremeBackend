const express = require('express');
const router = express.Router();
const choicesController = require('../controllers/choicesController');
const authenticate = require("../middleware/authMiddleware")

// Route to create a new choice
router.post('/choices', authenticate, choicesController.createChoice);

// Route to get all choices
router.get('/choices', authenticate, choicesController.getUserChoices);

// Route to get a specific choice by ID
// router.get('/choices/:id', authenticate, choicesController.getChoiceById);

// Route to update a choice by ID
router.put('/choices/:id', authenticate, choicesController.updateChoiceById);

// Route to delete a choice by ID
router.delete('/choices/:id', authenticate, choicesController.deleteChoiceById);

module.exports = router;
