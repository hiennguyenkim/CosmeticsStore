const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
} = require('../controllers/orderController');
const { requireAuth, requireStaff } = require('../middlewares/roleMiddleware');

router.use(requireAuth); // All order routes require auth

router.post('/', createOrder);
router.get('/my-orders', getMyOrders);
router.get('/:id', getOrderById);

// Staff and Admin actions
router.get('/', requireStaff, getOrders);
router.put('/:id/status', requireStaff, updateOrderStatus);

// Customer cancel route
router.put('/:id/cancel', cancelOrder);

module.exports = router;
