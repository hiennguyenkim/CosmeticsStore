const express = require('express');
const router = express.Router();
const path = require('path');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

// Hàm tiện ích để phục vụ tệp HTML từ thư mục views
const serveView = (fileName) => {
    return (req, res) => {
        res.sendFile(path.join(__dirname, '../views', fileName));
    };
};

// --- ROUTES GIAO DIỆN TỰ DO ---
router.get('/', serveView('index.html'));
router.get('/index.html', serveView('index.html'));
router.get('/about', serveView('about.html'));
router.get('/contact', serveView('contact.html'));
router.get('/feedback', serveView('feedback.html'));
router.get('/forgot-password', serveView('forgot-password.html'));
router.get('/forgot-password.html', serveView('forgot-password.html'));
router.get('/login', serveView('login.html'));
router.get('/register', serveView('register.html'));
router.get('/register.html', serveView('register.html'));
router.get('/cart', serveView('cart.html'));
router.get('/checkout', authMiddleware, serveView('checkout.html'));
router.get('/order-success', serveView('order-success.html'));
router.get('/products', serveView('products.html'));
router.get('/products.html', serveView('products.html'));
router.get('/products/:slug', serveView('product-detail.html'));
router.get('/404.html', serveView('404.html'));
router.get('/gioi-thieu.html', serveView('gioi-thieu.html'));
router.get('/tat-ca.html', serveView('tat-ca.html'));
router.get('/duong-da.html', serveView('duong-da.html'));
router.get('/cham-soc-toc.html', serveView('cham-soc-toc.html'));
router.get('/duong-the.html', serveView('duong-the.html'));
router.get('/chi-tiet-san-pham.html', serveView('chi-tiet-san-pham.html'));
router.get('/consultation.html', serveView('consultation.html'));
router.get('/consultation', serveView('consultation.html'));
router.get('/khuyen-mai.html', serveView('khuyen-mai.html'));
router.get('/phan-hoi.html', serveView('phan-hoi.html'));
router.get('/gio-hang.html', serveView('cart.html'));
router.get('/thanh-toan.html', authMiddleware, serveView('checkout.html'));
router.get('/don-hang.html', authMiddleware, serveView('don-hang.html'));
router.get('/login.html', serveView('login.html'));
router.get('/product-detail.html', serveView('product-detail.html'));
router.get('/thong-ke-doanh-thu.html', authMiddleware, roleMiddleware(['admin']), serveView('thong-ke-doanh-thu.html'));

// --- ROUTES DASHBOARD PHÂN QUYỀN (Đăng nhập mới truy cập được) ---
router.get('/user-dashboard.html', authMiddleware, serveView('user-dashboard.html'));
router.get('/user-dashboard', authMiddleware, serveView('user-dashboard.html'));

router.get(
    '/staff-dashboard.html', 
    authMiddleware, 
    roleMiddleware(['staff', 'admin']), 
    serveView('staff-dashboard.html')
);
router.get(
    '/staff-dashboard',
    authMiddleware,
    roleMiddleware(['staff', 'admin']),
    serveView('staff-dashboard.html')
);

router.get(
    '/admin-dashboard.html', 
    authMiddleware, 
    roleMiddleware(['admin']), 
    serveView('admin-dashboard.html')
);
router.get(
    '/admin-dashboard',
    authMiddleware,
    roleMiddleware(['admin']),
    serveView('admin-dashboard.html')
);

module.exports = router;
