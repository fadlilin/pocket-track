const express = require('express');

const router = express.Router();

const authController = require('../controllers/auth.controller');
const authenticate = require('../middleware/auth.middleware');

// POST /api/auth/register
router.post('/register', authController.register);

// Login
router.post('/login', authController.login);

// Logout
router.post('/logout', authController.logout);

// Get current user
router.get('/me', authenticate, authController.getMe);

module.exports = router;
