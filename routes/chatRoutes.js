const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

// Tất cả các route chat đều yêu cầu đăng nhập
router.use(authMiddleware);

router.post('/send', chatController.sendMessage);
router.get('/history/:userId?', chatController.getChatHistory);

// Chỉ Staff và Admin mới xem được danh sách các hội thoại chat hoạt động
router.get('/active-chats', roleMiddleware(['staff', 'admin']), chatController.getActiveChats);

module.exports = router;
