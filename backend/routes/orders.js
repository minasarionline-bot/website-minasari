const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  updateMyOrder,
  cancelMyOrder,
  getAllOrders,
  getOrderById,
  checkOrder,
  assignCourierAndShip,
  updateOrderStatus,
  getDashboardStats
} = require('../controllers/orderController');
const { verifyAdmin, verifyCustomer, optionalAuth } = require('../middleware/auth');
const {
  validateOrder,
  validateOrderUpdate,
  validateOrderStatus,
  validateOrderCheck
} = require('../middleware/validator');

// Public / optional-auth routes
router.post('/', optionalAuth, validateOrder, createOrder);
router.get('/check', validateOrderCheck, checkOrder);

// Customer protected routes (role: pelanggan)
router.get('/my-orders', verifyCustomer, getMyOrders);
router.put('/:id', verifyCustomer, validateOrderUpdate, updateMyOrder);
router.post('/:id/cancel', verifyCustomer, cancelMyOrder);

// Admin protected routes (role: admin)
router.get('/stats/dashboard', verifyAdmin, getDashboardStats);
router.get('/', verifyAdmin, getAllOrders);
router.get('/:id', verifyAdmin, getOrderById);
router.patch('/:id/assign-courier', verifyAdmin, assignCourierAndShip);
router.patch('/:id/status', verifyAdmin, validateOrderStatus, updateOrderStatus);

module.exports = router;
