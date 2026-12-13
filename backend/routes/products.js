const express = require('express');
const router = express.Router();
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateProductStock,
  toggleProductAvailability,
  getProductStockLogs,
  deleteProduct,
  toggleProductStatus
} = require('../controllers/productController');
const { verifyAdmin } = require('../middleware/auth');
const { uploadProduct } = require('../middleware/upload');
const { validateProduct, validateStockUpdate } = require('../middleware/validator');

// Public routes
router.get('/', getAllProducts);
router.get('/:id', getProductById);

// Protected routes (admin only)
router.post('/', verifyAdmin, uploadProduct.single('image'), validateProduct, createProduct);
router.put('/:id', verifyAdmin, uploadProduct.single('image'), validateProduct, updateProduct);
router.patch('/:id/stock', verifyAdmin, validateStockUpdate, updateProductStock);
router.patch('/:id/availability', verifyAdmin, toggleProductAvailability);
router.get('/:id/stock-logs', verifyAdmin, getProductStockLogs);
router.delete('/:id', verifyAdmin, deleteProduct);
router.patch('/:id/toggle-status', verifyAdmin, toggleProductStatus);

module.exports = router;
