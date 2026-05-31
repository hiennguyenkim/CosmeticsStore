const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const dotenv = require('dotenv');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

// Tải cấu hình biến môi trường
dotenv.config();

// Khởi tạo Express
const app = express();
app.disable('x-powered-by');

// Middleware cơ bản
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors());
app.use(mongoSanitize());
app.use('/api', rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.'
    }
}));

// Phục vụ tài nguyên tĩnh từ thư mục public/
app.use(express.static(path.join(__dirname, 'public')));

// Đăng ký các Route API
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const promotionRoutes = require('./routes/promotionRoutes');
const chatRoutes = require('./routes/chatRoutes');
const accountRoutes = require('./routes/accountRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/wishlist', wishlistRoutes);

// Đăng ký các Route Giao diện (Views)
const viewRoutes = require('./routes/viewRoutes');
app.use('/', viewRoutes);

// Trình quản lý lỗi (Error Handler Middleware)
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Đã xảy ra lỗi hệ thống bên trong Backend!',
        error: process.env.NODE_ENV === 'development' ? err.message : {}
    });
});


// Kết nối Cơ sở dữ liệu và Khởi động Server
const PORT = process.env.PORT || 3000;
const http = require('http');
const { Server } = require('socket.io');

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' }
});

// Socket.io Realtime Logic
io.on('connection', (socket) => {
    socket.on('join_room', (userId) => {
        socket.join(userId);
    });
    
    socket.on('send_message', (data) => {
        // Broadcast to receiver if they are in room
        if (data.receiverId) {
            io.to(data.receiverId).emit('receive_message', data);
        }
        // Also broadcast to staff/admin room
        io.to('staff_room').emit('receive_message', data);
    });

    socket.on('join_staff_room', () => {
        socket.join('staff_room');
    });
});

// Make io accessible globally if needed
app.set('socketio', io);

connectDB().then(() => {
    server.listen(PORT, () => {
        console.log('==================================================');
        console.log('LÁ XANH COSMETICS SERVER IS RUNNING ON PORT ' + PORT);
        console.log('Local Access URL: http://localhost:' + PORT);
        console.log('Socket.IO is active');
        console.log('Press Ctrl+C to terminate the server');
        console.log('==================================================');
    });
});
