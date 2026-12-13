const express = require('express');
const router = express.Router();
const {
  getAllCouriers,
  updateCourier,
  completeCourierDelivery
} = require('../controllers/courierController');
const { verifyAdmin } = require('../middleware/auth');

router.get('/', verifyAdmin, getAllCouriers);
router.put('/:id', verifyAdmin, updateCourier);
router.patch('/:id/complete', verifyAdmin, completeCourierDelivery);

module.exports = router;
