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
const settingRoutes = require('./routes/settingRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/settings', settingRoutes);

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

const User = require('./models/User');

const seedTestAccounts = async () => {
    try {
        const testAccounts = [
            {
                name: 'Quản trị viên Lá Xanh',
                email: 'admin@laxanh.vn',
                password: 'Admin@123',
                phone: '0987654321',
                address: '123 Đường Xanh, Quận 1, TP. HCM',
                role: 'admin',
                status: 'active',
            },
            {
                name: 'Nhân viên Tư vấn',
                email: 'staff@laxanh.vn',
                password: 'Staff@123',
                phone: '0901234567',
                address: '456 Phố Lá, Quận Bình Thạnh, TP. HCM',
                role: 'staff',
                status: 'active',
            },
            {
                name: 'Nguyễn Văn Khách',
                email: 'khach@gmail.com',
                password: 'User@123',
                phone: '0912345678',
                address: '789 Đường Hoa, Quận 3, TP. HCM',
                role: 'user',
                status: 'active',
            }
        ];

        for (const account of testAccounts) {
            const exists = await User.findOne({ email: account.email });
            if (!exists) {
                await User.create(account);
                console.log(`[Auto-Seed] Created test account: ${account.email}`);
            }
        }
    } catch (error) {
        console.error('[Auto-Seed] Error seeding test accounts:', error);
    }
};

const Setting = require('./models/Setting');
const seedDefaultSettings = async () => {
    try {
        const exists = await Setting.findOne();
        if (!exists) {
            await Setting.create({});
            console.log('[Auto-Seed] Created default system settings');
        }
    } catch (error) {
        console.error('[Auto-Seed] Error seeding settings:', error);
    }
};

connectDB().then(async () => {
    await seedTestAccounts();
    await seedDefaultSettings();
    server.listen(PORT, () => {
        console.log('==================================================');
        console.log('LÁ XANH COSMETICS SERVER IS RUNNING');
        console.log('Local Access URL: http://localhost:' + PORT);
        console.log('--------------------------------------------------');
        console.log('TÀI KHOẢN DÙNG THỬ (TEST ACCOUNTS):');
        console.log('1. Quản trị viên (Admin): admin@laxanh.vn / Admin@123');
        console.log('2. Nhân viên (Staff):     staff@laxanh.vn / Staff@123');
        console.log('3. Khách hàng (User):     khach@gmail.com / User@123');
        console.log('==================================================');
    });
});
