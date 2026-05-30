const express = require('express');
const router = express.Router();
const {
  register,
  login,
  logout,
  getMe,
  changePassword,
  forgotPassword,
} = require('../controllers/authController');
const { requireAuth } = require('../middlewares/roleMiddleware');

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);
router.put('/change-password', requireAuth, changePassword);
router.post('/forgot-password', forgotPassword);

module.exports = router;
