const observationModel = require('../models/Observation');
const observationValidationSchema = require('../validations/observationValidation');

exports.createObservation = async (req, res) => {
  try {
    const { error } = observationValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const existingObservation = await observationModel.findOne({
      observation: req.body.observation,
      userId: req.user._id,
    });
    if (existingObservation) {
      return res.status(409).json({ error: 'Observation already exists' });
    }

    req.body.userId = req.user._id;
    const newObservation = new observationModel(req.body);
    await newObservation.save();
    res.status(201).json({ message: 'Observation created successfully', observation: newObservation });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUserObservation = async (req, res) => {
  try {
    const userObservation = await observationModel.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(userObservation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateObservationById = async (req, res) => {
  try {
    // Verify ownership before updating
    const observation = await observationModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!observation) return res.status(404).json({ message: 'Observation not found' });

    const updatedObservation = await observationModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json({ message: 'Observation updated successfully', Observation: updatedObservation });
  } catch (error) {
    if (error.message && error.message.includes('duplicate key')) {
      return res.status(409).json({ error: 'Observation already exists' });
    }
    res.status(500).json({ error: 'Observation update failed' });
  }
};

exports.deleteObservationById = async (req, res) => {
  try {
    // Verify ownership before deleting
    const deletedObservation = await observationModel.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deletedObservation) return res.status(404).json({ message: 'Observation not found' });
    res.status(200).json({ message: 'Observation deleted successfully', Observation: deletedObservation });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
