const mongoose = require('mongoose');
const Habits = require('../models/habits'); // Update the path to your habits model

async function seedHabits() {
  try {
    // Connect to your MongoDB database
    await mongoose.connect('mongodb://localhost:27017/NewGoalTracker', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    const monthlyGoalId = new mongoose.Types.ObjectId('678413e9102bb9757f5bc4fb');
    const userId = new mongoose.Types.ObjectId('6639651ed7a3c184a6f829fe');
    const location = 'Abhu hail, PG, Dubai';
    const title = "Finance-Planning";
    const description = 'Stock Market - Mutual Funds';
    const plannedPeriodInMinutes = 25;

    const habits = [];

    // Generate 30 records for consecutive days
    for (let i = 0; i < 33; i++) {
      const startTime = new Date('2025-01-14T17:46:00.000Z');
      startTime.setDate(startTime.getDate() + i);

      const endTime = new Date(startTime);
      endTime.setMinutes(startTime.getMinutes() + plannedPeriodInMinutes);

      habits.push({
        monthlyGoalId,
        userId,
        title,
        description,
        plannedPeriodInMinutes,
        startTime,
        endTime,
        location,
        isDone: false,
        productivity: 0,
      });
    }

    // Insert the habits into the database
    await Habits.insertMany(habits);

    console.log('Successfully seeded 30 habits!');
  } catch (error) {
    console.error('Error seeding habits:', error);
  } finally {
    // Close the database connection
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedHabits();
