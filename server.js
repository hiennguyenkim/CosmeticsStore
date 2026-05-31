const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Tải cấu hình biến môi trường
dotenv.config();

// Khởi tạo Express
const app = express();

// Middleware cơ bản
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors());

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

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/feedbacks', feedbackRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/chat', chatRoutes);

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

// Hàm gieo dữ liệu mặc định (Database Seeder)
const seedDatabase = async () => {
    try {
        const User = require('./models/User');
        const Product = require('./models/Product');
        const Promotion = require('./models/Promotion');

        // 1. Gieo tài khoản mẫu (nếu chưa có)
        const userCount = await User.countDocuments();
        if (userCount === 0) {
            console.log('Database trống! Đang tạo tài khoản mẫu...');
            
            // Tài khoản Admin
            await User.create({
                name: 'Quản trị viên Giang Chít',
                email: 'admin@laxanh.com',
                password: 'admin123', // Sẽ được tự động băm nhờ pre-save hook
                phone: '0336332232',
                address: '31 Dịch Vọng Hậu, Cầu Giấy, Hà Nội',
                role: 'admin'
            });

            // Tài khoản Staff
            await User.create({
                name: 'Nhân viên Lá Xanh',
                email: 'staff@laxanh.com',
                password: 'staff123',
                phone: '0987654321',
                address: 'Cầu Giấy, Hà Nội',
                role: 'staff'
            });

            // Tài khoản Khách hàng
            await User.create({
                name: 'Khách hàng Trải nghiệm',
                email: 'user@laxanh.com',
                password: 'user123',
                phone: '0123456789',
                address: 'Quận Hoàn Kiếm, Hà Nội',
                role: 'user'
            });

            console.log('Đã tạo thành công 3 tài khoản thử nghiệm:');
            console.log('- Admin: admin@laxanh.com / admin123');
            console.log('- Staff: staff@laxanh.com / staff123');
            console.log('- User: user@laxanh.com / user123');
        }

        // 2. Gieo sản phẩm mẫu (nếu chưa có)
        const productCount = await Product.countDocuments();
        if (productCount === 0) {
            console.log('Đang gieo sản phẩm mỹ phẩm mẫu vào MongoDB...');
            const defaultProducts = [
                {
                    name: 'Tinh Chất Bí Đao',
                    category: 'duong-da',
                    price: 249000,
                    oldPrice: 290000,
                    image: '/img/tinhchatbidao.jpg',
                    description: 'Tinh chất bí đao hỗ trợ làm sáng da, giảm mụn, cấp ẩm tự nhiên và phục hồi da nhạy cảm.',
                    ingredients: 'Bí đao Việt Nam, Vitamin B3, rau má tươi.',
                    benefits: ['Giảm mụn thâm', 'Kháng khuẩn dịu nhẹ', 'Dưỡng sáng da', 'Cấp ẩm tự nhiên'],
                    stock: 45,
                    stars: 5,
                    reviewCount: 120
                },
                {
                    name: 'Kem Dưỡng Ẩm Nha Đam',
                    category: 'duong-da',
                    price: 189000,
                    oldPrice: 210000,
                    image: '/img/duongammat.jpg',
                    description: 'Kem dưỡng ẩm chuyên sâu từ nha đam rừng giúp da mềm mượt, khóa ẩm sâu 24 giờ và phục hồi làn da khô ráp.',
                    ingredients: 'Nha đam hữu cơ, vitamin E tinh khiết, bơ hạt mỡ.',
                    benefits: ['Dưỡng ẩm sâu', 'Khóa ẩm 24h', 'Làm dịu da khô', 'An toàn da nhạy cảm'],
                    stock: 60,
                    stars: 5,
                    reviewCount: 98
                },
                {
                    name: 'Dầu Gội Thảo Mộc Bưởi',
                    category: 'cham-soc-toc',
                    price: 159000,
                    oldPrice: 180000,
                    image: '/img/daugoi.jpg',
                    description: 'Dầu gội bưởi thảo mộc giúp sạch da đầu nhẹ nhàng, kích mọc tóc, giảm tình trạng tóc gãy rụng và nuôi tóc bồng bềnh.',
                    ingredients: 'Vỏ bưởi da xanh chưng cất, bồ kết nướng, sả chanh.',
                    benefits: ['Sạch gàu giảm ngứa', 'Kích mọc tóc nhanh', 'Ngăn tóc gãy rụng', 'Hương bưởi dễ chịu'],
                    stock: 35,
                    stars: 5,
                    reviewCount: 150
                },
                {
                    name: 'Sữa Tắm Hoa Trà',
                    category: 'duong-the',
                    price: 139000,
                    oldPrice: 155000,
                    image: '/img/suatamhoatra.jpg',
                    description: 'Sữa tắm chiết xuất hoa quả tự nhiên nhẹ nhàng lấy đi bã nhờn, lưu lại hương trà xanh thơm ngát sảng khoái suốt ngày dài.',
                    ingredients: 'Chiết xuất hoa trà, Vitamin B5 và glycerin.',
                    benefits: ['Làm sạch dịu nhẹ', 'Lưu hương thư giãn', 'Cân bằng độ ẩm', 'Mềm mịn làn da'],
                    stock: 50,
                    stars: 4,
                    reviewCount: 75
                },
                {
                    name: 'Bột Đậu Đỏ - Ủ Trắng',
                    category: 'duong-the',
                    price: 299000,
                    oldPrice: 350000,
                    image: '/img/botdaudo.jpg',
                    description: 'Bột đậu đỏ ủ trắng nguyên chất tẩy sạch lớp tế bào chết sần sùi, hỗ trợ làm sáng tone da tự nhiên và làm mờ các vết sạm.',
                    ingredients: '100% Đậu đỏ hữu cơ xay mịn.',
                    benefits: ['Ủ trắng toàn thân', 'Tẩy da chết cơ thể', 'Hỗ trợ mờ thâm', 'Hoàn toàn tự nhiên'],
                    stock: 25,
                    stars: 5,
                    reviewCount: 140
                },
                {
                    name: 'Son Môi Thiên Nhiên Sáp Ong',
                    category: 'khac',
                    price: 145000,
                    oldPrice: 180000,
                    image: '/img/son.jpg',
                    description: 'Son dưỡng sáp ong giàu dưỡng chất dưỡng ẩm sâu chống nứt nẻ môi, lên màu cam hồng tự nhiên xinh xắn.',
                    ingredients: 'Sáp ong tự nhiên, dầu hạnh nhân, bơ xoài.',
                    benefits: ['Dưỡng ẩm trị thâm', 'Chống khô nẻ môi', 'Màu cam hồng nhẹ', 'Không chứa chì'],
                    stock: 80,
                    stars: 5,
                    reviewCount: 88
                }
            ];

            await Product.insertMany(defaultProducts);
            console.log('Đã gieo thành công các sản phẩm mẫu vào MongoDB!');
        }

        // 3. Gieo mã giảm giá mẫu (nếu chưa có)
        const promoCount = await Promotion.countDocuments();
        if (promoCount === 0) {
            console.log('Đang gieo mã giảm giá mẫu...');
            await Promotion.create({
                code: 'LAXANH10',
                discountPercent: 10,
                description: 'Giảm giá 10% tổng đơn hàng chào mừng khai trương!',
                expiryDate: new Date('2027-12-31'),
                isActive: true
            });
            await Promotion.create({
                code: 'YEUTHUONG20',
                discountPercent: 20,
                description: 'Ưu đãi tri ân giảm giá cực khủng 20% cho mỹ phẩm Việt!',
                expiryDate: new Date('2027-12-31'),
                isActive: true
            });
            console.log('Đã gieo thành công 2 mã giảm giá: LAXANH10 và YEUTHUONG20!');
        }
    } catch (e) {
        console.error('Lỗi khi gieo dữ liệu mặc định:', e.message);
    }
};

// Kết nối Cơ sở dữ liệu và Khởi động Server
const PORT = process.env.PORT || 3000;

connectDB().then(() => {
    // Gieo dữ liệu khởi tạo
    seedDatabase().then(() => {
        app.listen(PORT, () => {
            console.log(`==================================================`);
            console.log(`LÁ XANH COSMETICS SERVER IS RUNNING ON PORT ${PORT}`);
            console.log(`Local Access URL: http://localhost:${PORT}`);
            console.log(`Press Ctrl+C to terminate the server`);
            console.log(`==================================================`);
        });
    });
});
