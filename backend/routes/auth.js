const express = require('express');
const router = express.Router();
const {
  login,
  registerCustomer,
  loginCustomer,
  getProfile,
  updateProfile,
  changePassword
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');
const {
  validateLogin,
  validateCustomerLogin,
  validateCustomerRegister
} = require('../middleware/validator');

// Public routes
router.post('/login', validateLogin, login);
router.post('/register', validateCustomerRegister, registerCustomer);
router.post('/customer/login', validateCustomerLogin, loginCustomer);

// Protected routes (admin & pelanggan)
router.get('/profile', verifyToken, getProfile);
router.put('/profile', verifyToken, updateProfile);
router.put('/change-password', verifyToken, changePassword);

module.exports = router;
