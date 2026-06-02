const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.post('/forgot-password', authController.forgotPassword);
router.get('/me', authMiddleware, authController.getMe);
router.put('/profile', authMiddleware, authController.uploadAvatar.single('avatar'), authController.updateProfile);

// Các route quản trị người dùng (chỉ dành cho Admin)
router.get('/users', authMiddleware, roleMiddleware(['admin']), authController.getAllUsers);
router.put('/users/:id/role', authMiddleware, roleMiddleware(['admin']), authController.updateUserRole);
router.put('/users/:id/status', authMiddleware, roleMiddleware(['admin']), authController.updateUserStatus);

module.exports = router;
