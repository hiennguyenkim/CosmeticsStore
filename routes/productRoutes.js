const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

router.get('/', productController.getProducts);
router.get('/slug/:slug', productController.getProductBySlug);
router.get('/:id', productController.getProductById);

// Các thao tác quản trị yêu cầu quyền Admin
router.post(
    '/',
    authMiddleware,
    roleMiddleware(['admin']),
    productController.upload.single('image'),
    productController.createProduct
);

router.put(
    '/:id',
    authMiddleware,
    roleMiddleware(['admin']),
    productController.upload.single('image'),
    productController.updateProduct
);

router.delete(
    '/:id',
    authMiddleware,
    roleMiddleware(['admin']),
    productController.deleteProduct
);

module.exports = router;
