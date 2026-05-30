const express = require('express');
const router = express.Router();
const {
  getAllFeedbacks,
  getProductFeedbacks,
  getMyFeedbacks,
  createFeedback,
  replyFeedback,
  updateFeedbackStatus,
  deleteFeedback,
} = require('../controllers/feedbackController');
const { requireAuth, requireStaff, requireAdmin } = require('../middlewares/roleMiddleware');

// Public review lookup
router.get('/product/:id', getProductFeedbacks);

// Customer endpoints
router.post('/', requireAuth, createFeedback);
router.get('/my-feedbacks', requireAuth, getMyFeedbacks);

// Staff and Admin endpoints
router.get('/', requireAuth, requireStaff, getAllFeedbacks);
router.put('/:id/reply', requireAuth, requireStaff, replyFeedback);
router.put('/:id/status', requireAuth, requireStaff, updateFeedbackStatus);

// Admin-only endpoints
router.delete('/:id', requireAuth, requireAdmin, deleteFeedback);

module.exports = router;
