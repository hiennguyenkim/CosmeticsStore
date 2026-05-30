const express = require('express');
const router = express.Router();
const path = require('path');

// Helper to serve view files
const serveView = (fileName) => {
  return (req, res) => {
    res.sendFile(path.join(__dirname, '../views', fileName));
  };
};

router.get('/', serveView('index.html'));
router.get('/products', serveView('products.html'));
router.get('/products/:slug', serveView('product-detail.html'));
router.get('/cart', serveView('cart.html'));
router.get('/checkout', serveView('checkout.html'));
router.get('/order-success', serveView('order-success.html'));
router.get('/feedback', serveView('feedback.html'));
router.get('/contact', serveView('contact.html'));
router.get('/about', serveView('about.html'));
router.get('/user-dashboard', serveView('user-dashboard.html'));
router.get('/staff-dashboard', serveView('staff-dashboard.html'));
router.get('/admin-dashboard', serveView('admin-dashboard.html'));
router.get('/login', serveView('login.html'));
router.get('/register', serveView('register.html'));
router.get('/forgot-password', serveView('forgot-password.html'));

module.exports = router;
