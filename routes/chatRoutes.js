const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const optionalAuthMiddleware = async (req, res, next) => {
    let token = req.cookies.token;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id).select('-password');
            if (user && user.status !== 'blocked') {
                req.user = user;
            }
        } catch (error) {
            // Ignore error for guests
        }
    }
    next();
};

// Route gửi tin nhắn hỗ trợ không bắt buộc đăng nhập (cho phép khách vãng lai và tư vấn)
router.post('/send', optionalAuthMiddleware, chatController.sendMessage);
router.get('/history/:userId?', optionalAuthMiddleware, chatController.getChatHistory);

// Tất cả các route chat còn lại đều yêu cầu đăng nhập
router.use(authMiddleware);

router.get('/staff-list', chatController.getStaffList);
router.get('/messages', chatController.getMessages);
router.put('/read', chatController.markMessagesRead);

// Chỉ Staff và Admin mới xem được danh sách các hội thoại chat hoạt động
router.get('/conversations', roleMiddleware(['staff', 'admin']), chatController.getConversations);
router.get('/active-chats', roleMiddleware(['staff', 'admin']), chatController.getActiveChats);

// Chỉ Admin mới xem được danh sách yêu cầu tư vấn và liên hệ
router.get('/admin/consultations', roleMiddleware(['admin']), chatController.getAdminConsultations);
router.get('/admin/contacts', roleMiddleware(['admin']), chatController.getAdminContacts);

module.exports = router;
