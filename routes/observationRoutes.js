const express = require('express');
const router = express.Router();
const observationController = require('../controllers/observationController');
const authenticate = require("../middleware/authMiddleware")

// Route to create a new observation
router.post('/observation', authenticate, observationController.createObservation);

// // Route to get all observation
 router.get('/observation', authenticate, observationController.getUserObservation);


// Route to update a observation by ID
router.put('/observation/:id', authenticate, observationController.updateObservationById);

// Route to delete a observation by ID
router.delete('/observation/:id', authenticate, observationController.deleteObservationById);

module.exports = router;
