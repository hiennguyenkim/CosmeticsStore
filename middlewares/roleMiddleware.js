const roleMiddleware = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            if (req.originalUrl.startsWith('/api/')) {
                return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
            } else {
                return res.redirect('/login.html');
            }
        }

        if (!allowedRoles.includes(req.user.role)) {
            if (req.originalUrl.startsWith('/api/')) {
                return res.status(403).json({ success: false, message: 'Bạn không có quyền thực hiện hành động này' });
            } else {
                return res.redirect('/');
            }
        }

        next();
    };
};

module.exports = roleMiddleware;
