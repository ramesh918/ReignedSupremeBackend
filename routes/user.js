// users.js

const express = require('express');
const router = express.Router();
const UserController = require('../controllers/userController');
const authenticate = require("../middleware/authMiddleware")

// Create a new user
router.post('/signup', UserController.createUser);
router.post('/login', UserController.login);

// Get a list of all users
router.get('/user', authenticate, UserController.getAllUsers);

// Get a single user by ID
router.get('/user/:id', authenticate, UserController.getUserById);

// Update a user by ID
router.put('/user/:id', authenticate, UserController.updateUserById);

// Delete a user by ID
router.delete('/user/:id', authenticate, UserController.deleteUserById);

module.exports = router;
