const mongoose = require('mongoose');

const observationSchema = new mongoose.Schema({

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Reference to the User model, assuming you have a User model.
    required: true,
  },
  observation: {
    type: String,
    required: true, // Assuming observation is a required field

  },
  actionPlan: {
    type: [String], // Array of strings
    required: true, // Assuming actionPlan is a required field
  },
  // Automatically adds createdAt and updatedAt fields
}, {
  timestamps: true, // Place it here, in the schema options object
});

const Observation = mongoose.model('Observation', observationSchema);

module.exports = Observation;
