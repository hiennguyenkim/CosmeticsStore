const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please login.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'User not found. Authentication failed.' });
    }

    if (user.status === 'blocked') {
      res.clearCookie('token');
      return res.status(403).json({ message: 'Your account has been blocked. Access denied.' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.clearCookie('token');
    return res.status(401).json({ message: 'Session expired or invalid token. Please login again.' });
  }
};

module.exports = authMiddleware;
