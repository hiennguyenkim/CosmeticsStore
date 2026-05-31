const express = require('express');
const router = express.Router();
const promotionController = require('../controllers/promotionController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

router.get('/', promotionController.getPromotions);
router.post('/apply', authMiddleware, promotionController.applyPromotion);

// Chỉ có Admin mới có quyền tạo mã giảm giá mới
router.post('/', authMiddleware, roleMiddleware(['admin']), promotionController.createPromotion);

module.exports = router;
