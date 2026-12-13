const express = require('express');
const router = express.Router();
const {
  uploadPayment,
  getPaymentsByOrderId,
  verifyPayment,
  getPendingPayments,
  getAllPayments
} = require('../controllers/paymentController');
const { verifyAdmin } = require('../middleware/auth');
const { uploadPayment: uploadMiddleware } = require('../middleware/upload');
const { validatePaymentVerification } = require('../middleware/validator');

// Public routes
router.post('/upload', uploadMiddleware.single('payment_proof'), uploadPayment);

// Protected routes (admin only)
router.get('/', verifyAdmin, getAllPayments);
router.get('/pending', verifyAdmin, getPendingPayments);
router.get('/order/:orderId', verifyAdmin, getPaymentsByOrderId);
router.patch('/:id/verify', verifyAdmin, validatePaymentVerification, verifyPayment);

module.exports = router;
