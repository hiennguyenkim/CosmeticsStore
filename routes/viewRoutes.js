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
router.get('/gioi-thieu.html', serveView('gioi-thieu.html'));
router.get('/tat-ca.html', serveView('tat-ca.html'));
router.get('/duong-da.html', serveView('duong-da.html'));
router.get('/cham-soc-toc.html', serveView('cham-soc-toc.html'));
router.get('/duong-the.html', serveView('duong-the.html'));
router.get('/chi-tiet-san-pham.html', serveView('chi-tiet-san-pham.html'));
router.get('/khuyen-mai.html', serveView('khuyen-mai.html'));
router.get('/phan-hoi.html', serveView('phan-hoi.html'));
router.get('/gio-hang.html', serveView('gio-hang.html'));
router.get('/thanh-toan.html', serveView('thanh-toan.html'));
router.get('/don-hang.html', serveView('don-hang.html'));
router.get('/login.html', serveView('login.html'));
router.get('/thong-ke-doanh-thu.html', serveView('thong-ke-doanh-thu.html'));

// --- ROUTES DASHBOARD PHÂN QUYỀN (Đăng nhập mới truy cập được) ---
router.get('/user-dashboard.html', authMiddleware, serveView('user-dashboard.html'));

router.get(
    '/staff-dashboard.html', 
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

module.exports = router;
