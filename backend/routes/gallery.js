const express = require('express');
const router = express.Router();
const {
  getAllGallery,
  getGalleryById,
  createGallery,
  updateGallery,
  deleteGallery,
  toggleGalleryStatus
} = require('../controllers/galleryController');
const { verifyAdmin } = require('../middleware/auth');
const { uploadGallery } = require('../middleware/upload');

// Public routes
router.get('/', getAllGallery);
router.get('/:id', getGalleryById);

// Protected routes (admin only)
router.post('/', verifyAdmin, uploadGallery.single('image'), createGallery);
router.put('/:id', verifyAdmin, uploadGallery.single('image'), updateGallery);
router.delete('/:id', verifyAdmin, deleteGallery);
router.patch('/:id/toggle-status', verifyAdmin, toggleGalleryStatus);

module.exports = router;
