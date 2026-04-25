// updateWeeklyGoal.js
const mongoose = require("mongoose");

// Replace with your MongoDB connection string
const uri = "mongodb://127.0.0.1:27017/NewGoalTracker"; // or Atlas URI

// Define a schema (loose if you don't need strict validation)
const yourSchema = new mongoose.Schema(
  {
    title: String,
    weeklyGoalId: mongoose.Schema.Types.ObjectId
  },
  { collection: "habits" } // replace with your collection
);

const YourModel = mongoose.model("Habits", yourSchema);

async function run() {
  try {
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });

    const result = await YourModel.updateMany(
      { title: "Become Fit Month 3 - Week 1" },
      { $set: { weeklyGoalId: new mongoose.Types.ObjectId("68e1427269c2e93e70b99b94") } }
    );

    console.log(`${result.matchedCount} document(s) matched`);
    console.log(`${result.modifiedCount} document(s) updated`);
  } catch (err) {
    console.error(err);
  } finally {
    await mongoose.disconnect();
  }
}

run();
