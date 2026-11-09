const express = require('express');
const router = express.Router();
const habitsController = require('../controllers/habitsController');
const habitsRecurringController = require('../controllers/habitsRecurrning')
const authenticate = require("../middleware/authMiddleware")

// Route to create a new Habit
router.post('/habits', authenticate, habitsController.createHabit);

router.post('/habitsRecurring', authenticate, habitsRecurringController.createRecurringHabits);

// // Route to get all habit

 router.get('/habits', authenticate, habitsController.getHabits);

 router.get('/habits/time-range', authenticate, habitsController.getHabitsForUserWithinTimeRange);
 router.get('/habits/productivity-range', authenticate, habitsController.getProductivityRange);
 //          /habits/time-range

// // // Route to update a habit by ID
router.put('/habits/:id', authenticate, habitsController.updateHabitById);

// // Route to delete a habit by ID
 router.delete('/habits/series/:seriesId', authenticate, habitsController.deleteHabitSeries);
 router.delete('/habits/:id', authenticate, habitsController.deleteHabit);

 module.exports = router;
