const express = require('express');
const router = express.Router();
const {
  getSettings,
  updateSettings,
  uploadHeroBackground
} = require('../controllers/settingsController');
const { verifyAdmin } = require('../middleware/auth');
const { uploadBackground } = require('../middleware/upload');

// Public route to get site settings
router.get('/', getSettings);

// Protected routes (admin only)
router.put('/', verifyAdmin, updateSettings);
router.post('/hero-background', verifyAdmin, uploadBackground.single('background'), uploadHeroBackground);

module.exports = router;
