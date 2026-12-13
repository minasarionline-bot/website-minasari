const express = require('express');
const router = express.Router();
const {
  getAllProfile,
  getProfileById,
  createProfile,
  updateProfile,
  deleteProfile
} = require('../controllers/profileController');
const { verifyAdmin } = require('../middleware/auth');

// Public routes
router.get('/', getAllProfile);
router.get('/:id', getProfileById);

// Protected routes (admin only)
router.post('/', verifyAdmin, createProfile);
router.put('/:id', verifyAdmin, updateProfile);
router.delete('/:id', verifyAdmin, deleteProfile);

module.exports = router;
