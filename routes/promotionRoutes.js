const express = require('express');
const router = express.Router();
const {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  applyPromotion,
} = require('../controllers/promotionController');
const { requireAuth, requireAdmin } = require('../middlewares/roleMiddleware');

// Public endpoints but secured by login for application
router.post('/apply', requireAuth, applyPromotion);

// Admin-only CRUD operations
router.get('/', requireAuth, requireAdmin, getPromotions);
router.post('/', requireAuth, requireAdmin, createPromotion);
router.put('/:id', requireAuth, requireAdmin, updatePromotion);
router.delete('/:id', requireAuth, requireAdmin, deletePromotion);

module.exports = router;
