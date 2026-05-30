const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProductById,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  toggleFeatured,
} = require('../controllers/productController');
const { requireAuth, requireAdmin } = require('../middlewares/roleMiddleware');
const upload = require('../middlewares/uploadMiddleware');

// Public routes
router.get('/', getProducts);
router.get('/:id', getProductById);
router.get('/slug/:slug', getProductBySlug);

// Admin-only routes
router.post('/', requireAuth, requireAdmin, upload.array('images', 5), createProduct);
router.put('/:id', requireAuth, requireAdmin, upload.array('images', 5), updateProduct);
router.delete('/:id', requireAuth, requireAdmin, deleteProduct);
router.put('/:id/featured', requireAuth, requireAdmin, toggleFeatured);

module.exports = router;
