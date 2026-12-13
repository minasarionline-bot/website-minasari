const express = require('express');
const router = express.Router();
const {
  getSalesReport,
  getProductSalesReport,
  getOrdersReport,
  getSummaryReport
} = require('../controllers/reportController');
const { verifyAdmin } = require('../middleware/auth');

// All report routes require admin authentication
router.get('/sales', verifyAdmin, getSalesReport);
router.get('/products', verifyAdmin, getProductSalesReport);
router.get('/orders', verifyAdmin, getOrdersReport);
router.get('/summary', verifyAdmin, getSummaryReport);

module.exports = router;
