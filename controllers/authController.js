const User = require('../models/User');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Tạo token JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d'
    });
};

// Đăng ký người dùng mới
exports.register = async (req, res) => {
    try {
        const { name, email, password, phone, address } = req.body;

        // Kiểm tra xem email đã tồn tại chưa
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'Email đã được đăng ký bởi tài khoản khác' });
        }

        // Tạo người dùng mới
        const user = await User.create({
            name,
            email,
            password,
            phone: phone || '',
            address: address || '',
            role: 'user' // Mặc định tài khoản đăng ký là user
        });

        // Tạo token và lưu vào cookie
        const token = generateToken(user._id);
        res.clearCookie('token', { path: '/api/auth' });
        res.clearCookie('token', { path: '/api/auth/' });
        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 30 * 24 * 60 * 60 * 1000, // 30 ngày
            path: '/'
        });

        res.status(201).json({
            success: true,
            message: 'Đăng ký tài khoản thành công',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                address: user.address,
                role: user.role
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Đăng nhập
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đầy đủ email và mật khẩu' });
        }

        // Tìm người dùng theo email
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác' });
        }

        // Kiểm tra mật khẩu
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác' });
        }

        // Kiểm tra trạng thái tài khoản
        if (user.status === 'blocked') {
            return res.status(403).json({ success: false, message: 'Tài khoản của bạn đang bị khóa. Vui lòng liên hệ hỗ trợ.' });
        }

        // Tạo token và lưu vào cookie
        const token = generateToken(user._id);
        res.clearCookie('token', { path: '/api/auth' });
        res.clearCookie('token', { path: '/api/auth/' });
        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 30 * 24 * 60 * 60 * 1000, // 30 ngày
            path: '/'
        });

        res.status(200).json({
            success: true,
            message: 'Đăng nhập thành công',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                address: user.address,
                role: user.role
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Đăng xuất
exports.logout = (req, res) => {
    res.clearCookie('token', { path: '/' });
    res.clearCookie('token', { path: '/api/auth' });
    res.clearCookie('token', { path: '/api/auth/' });
    res.status(200).json({ success: true, message: 'Đăng xuất thành công' });
};

// Lấy thông tin tài khoản hiện tại
exports.getMe = async (req, res) => {
    try {
        // req.user đã được gán bởi authMiddleware
        res.status(200).json({
            success: true,
            user: req.user
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Khôi phục mật khẩu (Giả lập OTP như trong kế hoạch)
exports.forgotPassword = async (req, res) => {
    try {
        const { email, newPassword } = req.body;

        if (!email) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp email tài khoản' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản với email này' });
        }

        if (newPassword) {
            // Cập nhật mật khẩu mới (hook pre save sẽ băm mật khẩu tự động)
            user.password = newPassword;
            await user.save();
            return res.status(200).json({ success: true, message: 'Khôi phục và đổi mật khẩu mới thành công!' });
        }

        // Nếu chỉ gửi email để kiểm tra
        res.status(200).json({ 
            success: true, 
            message: 'Một mã xác minh OTP giả lập đã được gửi đến email của bạn. Vui lòng nhập mật khẩu mới để hoàn tất.' 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ==========================================================================
// ADMIN USER MANAGEMENT ENDPOINTS
// ==========================================================================

// Lấy danh sách toàn bộ tài khoản (chỉ Admin)
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            users
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Cập nhật vai trò tài khoản (chỉ Admin)
exports.updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        if (!['user', 'staff', 'admin'].includes(role)) {
            return res.status(400).json({ success: false, message: 'Vai trò phân quyền không hợp lệ' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
        }

        user.role = role;
        await user.save();

        res.status(200).json({
            success: true,
            message: `Đã cập nhật phân quyền tài khoản thành #${role.toUpperCase()} thành công`,
            user
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Cập nhật trạng thái khóa/mở khóa tài khoản (chỉ Admin)
exports.updateUserStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!['active', 'blocked'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ' });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
        }

        user.status = status;
        await user.save();

        res.status(200).json({
            success: true,
            message: `Tài khoản đã được cập nhật thành công sang trạng thái #${status.toUpperCase()}`,
            user
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Cấu hình lưu trữ avatar
const avatarStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dest = path.join(__dirname, '../public/img/avatars/');
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }
        cb(null, dest);
    },
    filename: function (req, file, cb) {
        cb(null, 'avatar-' + Date.now() + path.extname(file.originalname));
    }
});

const avatarFileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Chỉ chấp nhận file hình ảnh!'), false);
    }
};

exports.uploadAvatar = multer({
    storage: avatarStorage,
    fileFilter: avatarFileFilter,
    limits: { fileSize: 2 * 1024 * 1024 } // 2MB
});

exports.updateProfile = async (req, res) => {
    try {
        const { name, phone, address } = req.body;
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
        }

        user.name = name || user.name;
        user.phone = phone !== undefined ? phone : user.phone;
        user.address = address !== undefined ? address : user.address;

        if (req.file) {
            // Xóa avatar cũ nếu có và không phải là avatar mặc định
            if (user.avatar && user.avatar.startsWith('/img/avatars/') && !user.avatar.includes('placeholder')) {
                const oldPath = path.join(__dirname, '../public', user.avatar);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            user.avatar = `/img/avatars/${req.file.filename}`;
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Cập nhật thông tin hồ sơ thành công!',
            user: {
                id: user._id,
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                address: user.address,
                role: user.role,
                avatar: user.avatar
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
