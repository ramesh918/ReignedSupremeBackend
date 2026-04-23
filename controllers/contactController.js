const Contact = require('../models/Contact');
const moment = require('moment');

exports.createContact = async (req, res) => {
  try {
    const contact = new Contact({ ...req.body, userId: req.user._id });
    await contact.save();
    res.status(201).json(contact);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getContacts = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { userId: req.user._id };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }
    const contacts = await Contact.find(filter).sort({ createdAt: -1 });
    res.status(200).json(contacts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getFollowUps = async (req, res) => {
  try {
    const inSevenDays = moment().add(7, 'days').endOf('day').toDate();
    const contacts = await Contact.find({
      userId: req.user._id,
      followUpDate: { $gte: new Date(), $lte: inSevenDays },
    }).sort({ followUpDate: 1 });
    res.status(200).json(contacts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateContact = async (req, res) => {
  try {
    const contact = await Contact.findOne({ _id: req.params.id, userId: req.user._id });
    if (!contact) return res.status(404).json({ message: 'Contact not found' });
    Object.assign(contact, req.body);
    await contact.save();
    res.status(200).json(contact);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteContact = async (req, res) => {
  try {
    const contact = await Contact.findOne({ _id: req.params.id, userId: req.user._id });
    if (!contact) return res.status(404).json({ message: 'Contact not found' });
    await Contact.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Contact deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
