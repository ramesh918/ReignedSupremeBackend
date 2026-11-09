const observationModel = require('../models/Observation');
const observationValidationSchema = require('../validations/observationValidation');

exports.createObservation = async (req, res) => {
  try {
    const { error } = observationValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    req.body.userId = req.user._id;
    const newObservation = new observationModel(req.body);
    await newObservation.save();
    res.status(201).json(newObservation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUserObservation = async (req, res) => {
  try {
    const observations = await observationModel
      .find({ userId: req.user._id })
      .sort({ createdAt: 1 });
    res.status(200).json(observations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateObservationById = async (req, res) => {
  try {
    const { error } = observationValidationSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const observation = await observationModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!observation) return res.status(404).json({ error: 'Observation not found' });

    observation.observation = req.body.observation;
    observation.category = req.body.category;
    const updated = await observation.save();
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteObservationById = async (req, res) => {
  try {
    const deleted = await observationModel.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) return res.status(404).json({ error: 'Observation not found' });
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
