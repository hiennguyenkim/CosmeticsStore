const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware xác thực không bắt buộc để kiểm tra vai trò khách/nhân viên khi xem phản hồi
const optionalAuth = async (req, res, next) => {
    const token = req.cookies.token;
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');
        } catch (e) {
            // bỏ qua lỗi
        }
    }
    next();
};

router.post('/', optionalAuth, feedbackController.createFeedback);
router.get('/my-feedbacks', authMiddleware, feedbackController.getMyFeedbacks);
router.get('/product/:productId', feedbackController.getFeedbacksByProduct);
router.get('/', optionalAuth, feedbackController.getFeedbacks);

// Nhân viên hoặc Admin trả lời phản hồi
router.put('/:id/status', authMiddleware, roleMiddleware(['staff', 'admin']), feedbackController.updateFeedbackStatus);
router.put('/:id/reply', authMiddleware, roleMiddleware(['staff', 'admin']), feedbackController.replyFeedback);

module.exports = router;
