const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

// Tất cả các route đơn hàng yêu cầu đăng nhập
router.use(authMiddleware);

router.post('/', orderController.createOrder);
router.get('/', roleMiddleware(['staff', 'admin']), orderController.getAllOrdersRaw);
router.get('/my-orders', orderController.getMyOrders);

// Route dành cho Staff & Admin quản lý đơn hàng
router.get('/all', roleMiddleware(['staff', 'admin']), orderController.getAllOrders);
router.put('/:id/status', roleMiddleware(['staff', 'admin']), orderController.updateOrderStatus);

// Route dành cho User hủy đơn của mình
router.put('/:id/cancel', orderController.cancelOrder);
router.get('/:id', orderController.getOrderById);

module.exports = router;
