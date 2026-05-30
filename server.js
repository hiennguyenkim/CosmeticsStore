require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const errorMiddleware = require('./middlewares/errorMiddleware');

// Connect to database
connectDB();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve static assets
app.use(express.static(path.join(__dirname, 'public')));
// Serve static uploads
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// View Routes
const viewRoutes = require('./routes/viewRoutes');
app.use('/', viewRoutes);

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/promotions', require('./routes/promotionRoutes'));
app.use('/api/feedbacks', require('./routes/feedbackRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/accounts', require('./routes/accountRoutes'));

// 404 Route for views that don't match and API requests
app.use((req, res, next) => {
  if (req.originalUrl.startsWith('/api')) {
    res.status(404).json({ message: 'API Endpoint not found' });
  } else {
    res.status(404).sendFile(path.join(__dirname, 'views/404.html'));
  }
});

// Error handling middleware
app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  console.log(`Local URL (Ctrl+Click to open): http://localhost:${PORT}`);
});
