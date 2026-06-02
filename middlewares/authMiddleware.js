const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
    let token = req.cookies.token;

    // Kiểm tra header Authorization nếu không có cookie (dành cho API client độc lập)
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        if (req.originalUrl.startsWith('/api/')) {
            return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để thực hiện chức năng này' });
        } else {
            return res.redirect('/login.html');
        }
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        
        if (!user) {
            if (req.originalUrl.startsWith('/api/')) {
                return res.status(401).json({ success: false, message: 'Tài khoản không tồn tại' });
            } else {
                return res.redirect('/login.html');
            }
        }
        
        if (user.status === 'blocked') {
            res.clearCookie('token', { path: '/' });
            res.clearCookie('token', { path: '/api/auth' });
            res.clearCookie('token', { path: '/api/auth/' });
            if (req.originalUrl.startsWith('/api/')) {
                return res.status(403).json({ success: false, message: 'Tài khoản của bạn đã bị khóa' });
            } else {
                return res.redirect('/login.html?blocked=true');
            }
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('[authMiddleware] Token verification failed:', error);
        res.clearCookie('token', { path: '/' });
        res.clearCookie('token', { path: '/api/auth' });
        res.clearCookie('token', { path: '/api/auth/' });
        if (req.originalUrl.startsWith('/api/')) {
            return res.status(401).json({ success: false, message: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.' });
        } else {
            return res.redirect('/login.html');
        }
    }
};

module.exports = authMiddleware;
