const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { inMemoryDb } = require('../db/connection');
const { generateTokens, authenticate } = require('../middleware/auth');

// Register traveler or manager
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, fullName, role = 'TRAVELER', phone } = req.body;
    if (!email || !password || !fullName) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email, password, and fullName are required' }
      });
    }

    const existing = inMemoryDb.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: 'USER_EXISTS', message: 'An account with this email already exists' }
      });
    }

    const passwordHash = await bcrypt.hash(password, 8);
    const newUser = {
      id: uuidv4(),
      email: email.toLowerCase(),
      passwordHash,
      fullName,
      role: ['TRAVELER', 'PROPERTY_MANAGER'].includes(role) ? role : 'TRAVELER',
      phone: phone || null,
      isActive: true,
      createdAt: new Date()
    };
    inMemoryDb.users.push(newUser);

    const tokens = generateTokens(newUser);
    res.status(201).json({
      success: true,
      data: {
        user: { id: newUser.id, email: newUser.email, fullName: newUser.fullName, role: newUser.role },
        ...tokens
      }
    });
  } catch (err) {
    next(err);
  }
});

// Login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email and password are required' }
      });
    }

    const user = inMemoryDb.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' }
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' }
      });
    }

    const tokens = generateTokens(user);
    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
        ...tokens
      }
    });
  } catch (err) {
    next(err);
  }
});

// Get current profile
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = inMemoryDb.users.find(u => u.id === req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } });
    }
    res.json({
      success: true,
      data: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, phone: user.phone }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
