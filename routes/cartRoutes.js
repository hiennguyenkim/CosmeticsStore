const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const authMiddleware = require('../middlewares/authMiddleware');

// Tất cả các route giỏ hàng yêu cầu người dùng đăng nhập
router.use(authMiddleware);

router.get('/', cartController.getCart);
router.post('/add', cartController.addToCart);
router.put('/update', cartController.updateCartItemQuantity);
router.delete('/clear', cartController.clearCart);
router.delete('/remove/:productId', cartController.removeCartItem);

module.exports = router;
