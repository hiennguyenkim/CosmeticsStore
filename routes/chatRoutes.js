const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getConversations,
  getMessages,
  markAsRead,
  getStaffList,
} = require('../controllers/chatController');
const { requireAuth, requireStaff } = require('../middlewares/roleMiddleware');

// Public staff directory
router.get('/staff-list', getStaffList);

// Secured chat operations
router.post('/send', requireAuth, sendMessage);
router.get('/messages', requireAuth, getMessages);
router.put('/read', requireAuth, markAsRead);

// Staff conversation queue
router.get('/conversations', requireAuth, requireStaff, getConversations);

module.exports = router;
