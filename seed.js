require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Product = require('./models/Product');
const Promotion = require('./models/Promotion');
const Order = require('./models/Order');
const Feedback = require('./models/Feedback');
const Cart = require('./models/Cart');
const Message = require('./models/Message');
const generateSlug = require('./utils/generateSlug');
const generateOrderCode = require('./utils/generateOrderCode');

const recalculateProductRating = async (productId) => {
  const feedbacks = await Feedback.find({ productId, status: 'approved' });
  const avg = feedbacks.length
    ? feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length
    : 0;
  await Product.findByIdAndUpdate(productId, {
    stars: Math.round(avg * 10) / 10,
    reviewCount: feedbacks.length,
  });
};

const seedData = async () => {
  try {
    console.log('Connecting to database for seeding...');
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Database connected!');

    // Clear existing data
    console.log('Clearing existing collections...');
    await User.deleteMany({});
    await Product.deleteMany({});
    await Promotion.deleteMany({});
    await Order.deleteMany({});
    await Feedback.deleteMany({});
    await Cart.deleteMany({});
    await Message.deleteMany({});
    console.log('Collections cleared!');

    // 1. Create Users
    console.log('Seeding Users...');
    const hashedAdminPassword = await bcrypt.hash('Admin@123', 10);
    const hashedStaffPassword = await bcrypt.hash('Staff@123', 10);
    const hashedUserPassword = await bcrypt.hash('User@123', 10);

    const admin = await User.create({
      name: 'Quản trị viên Lá Xanh',
      email: 'admin@laxanh.vn',
      password: hashedAdminPassword,
      phone: '0987654321',
      address: '123 Đường Xanh, Quận 1, TP. HCM',
      role: 'admin',
      status: 'active',
    });

    const staff = await User.create({
      name: 'Nhân viên Tư vấn',
      email: 'staff@laxanh.vn',
      password: hashedStaffPassword,
      phone: '0901234567',
      address: '456 Phố Lá, Quận Bình Thạnh, TP. HCM',
      role: 'staff',
      status: 'active',
    });

    const user = await User.create({
      name: 'Nguyễn Văn Khách',
      email: 'khach@gmail.com',
      password: hashedUserPassword,
      phone: '0912345678',
      address: '789 Đường Hoa, Quận 3, TP. HCM',
      role: 'user',
      status: 'active',
    });
    console.log('Users seeded successfully!');

    // 2. Create Products
    console.log('Seeding Products...');
    const productsData = [
      {
        name: 'Kem dưỡng ẩm trà xanh organic',
        category: 'skincare',
        brand: 'Lá Xanh',
        price: 250000,
        oldPrice: 290000,
        images: ['https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?q=80&w=600'],
        description: 'Kem dưỡng ẩm chiết xuất từ trà xanh hữu cơ giúp cung cấp độ ẩm sâu cho da nhạy cảm.',
        ingredients: 'Chiết xuất trà xanh 80%, Hyaluronic Acid, Glycerin, tinh dầu tràm trà.',
        benefits: 'Cấp ẩm sâu, kháng viêm, làm dịu các nốt mụn đỏ và tái tạo làn da tươi trẻ.',
        usage: 'Thoa đều lên da mặt sạch vào mỗi buổi sáng và tối. Vỗ nhẹ để dưỡng chất thẩm thấu.',
        stock: 50,
        isFeatured: true,
      },
      {
        name: 'Serum Vitamin C sáng da mờ thâm',
        category: 'skincare',
        brand: 'Lá Xanh',
        price: 320000,
        oldPrice: 380000,
        images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=600'],
        description: 'Serum đậm đặc chứa 15% Vitamin C giúp nuôi dưỡng làn da trắng sáng hồng tự nhiên.',
        ingredients: '15% L-Ascorbic Acid, Ferulic Acid, Vitamin E, chiết xuất cam thảo.',
        benefits: 'Làm mờ vết thâm mụn, tàn nhang, kích thích sản sinh collagen chống lão hóa.',
        usage: 'Sử dụng 3-4 giọt thoa đều lên da sau bước toner. Sử dụng kem chống nắng kỹ vào ban ngày.',
        stock: 40,
        isFeatured: true,
      },
      {
        name: 'Sữa rửa mặt hoa cúc dịu nhẹ',
        category: 'skincare',
        brand: 'Lá Xanh',
        price: 180000,
        oldPrice: 210000,
        images: ['https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=600'],
        description: 'Sữa rửa mặt dạng gel tạo bọt nhẹ dịu, giúp làm sạch sâu bụi bẩn mà không khô da.',
        ingredients: 'Chiết xuất hoa cúc La Mã, chiết xuất rau má, Cocamidopropyl Betaine.',
        benefits: 'Làm sạch bụi mịn, dầu thừa, giữ ẩm tự nhiên và cân bằng độ pH hoàn hảo.',
        usage: 'Lấy lượng vừa đủ, tạo bọt với nước, massage nhẹ nhàng trên da mặt rồi rửa sạch.',
        stock: 60,
        isFeatured: false,
      },
      {
        name: 'Toner rau má tràm trà cân bằng da',
        category: 'skincare',
        brand: 'Lá Xanh',
        price: 150000,
        oldPrice: 180000,
        images: ['https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?q=80&w=600'],
        description: 'Nước hoa hồng kháng viêm cho da dầu mụn từ chiết xuất rau má rừng và tinh dầu tràm trà.',
        ingredients: 'Chiết xuất rau má 90%, tinh dầu tràm trà, Salicylic Acid 0.5%, Witch Hazel.',
        benefits: 'Cân bằng độ ẩm, se khít lỗ chân lông, kháng khuẩn và giảm sưng viêm hiệu quả.',
        usage: 'Thấm toner lên bông tẩy trang rồi lau nhẹ toàn mặt, hoặc vỗ trực tiếp bằng tay.',
        stock: 75,
        isFeatured: false,
      },
      {
        name: 'Kem chống nắng vật lý SPF50+ PA++++',
        category: 'sunscreen',
        brand: 'Lá Xanh',
        price: 280000,
        oldPrice: 320000,
        images: ['https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?q=80&w=600'],
        description: 'Kem chống nắng nâng tông tự nhiên, bảo vệ da vượt trội dưới ánh nắng mặt trời.',
        ingredients: 'Zinc Oxide, Titanium Dioxide, chiết xuất lô hội, trà xanh.',
        benefits: 'Chống tia UVA/UVB cường độ cao, làm dịu da bỏng rát và nâng tông trắng hồng nhẹ.',
        usage: 'Thoa một lượng bằng đồng xu lên mặt trước khi ra ngoài 20 phút. Thoa lại sau 4 giờ.',
        stock: 45,
        isFeatured: true,
      },
      {
        name: 'Xịt chống nắng lô hội mát lạnh',
        category: 'sunscreen',
        brand: 'Lá Xanh',
        price: 240000,
        oldPrice: 270000,
        images: ['https://images.unsplash.com/photo-1526947425960-945c6e72858f?q=80&w=600'],
        description: 'Dạng xịt tiện lợi giúp bảo vệ làn da toàn thân dễ dàng và mang lại cảm giác mát lạnh tức thì.',
        ingredients: 'Chiết xuất lô hội, nước khoáng núi lửa, Ethylhexyl Methoxycinnamate.',
        benefits: 'Chống nắng toàn thân tiện lợi, cấp nước tức thì, hạ nhiệt độ da.',
        usage: 'Lắc đều và xịt cách da 15-20cm. Dùng trước khi ra nắng hoặc khi hoạt động ngoài trời.',
        stock: 35,
        isFeatured: false,
      },
      {
        name: 'Son dưỡng môi dừa bến tre hồng tự nhiên',
        category: 'makeup',
        brand: 'Lá Xanh',
        price: 90000,
        oldPrice: 120000,
        images: ['https://images.unsplash.com/photo-1586495777744-4413f21062fa?q=80&w=600'],
        description: 'Son dưỡng làm hồng môi từ dầu dừa nguyên chất Bến Tre và sáp ong thiên nhiên.',
        ingredients: 'Dầu dừa tinh khiết, sáp ong, Shea butter, Vitamin E, màu khoáng tự nhiên.',
        benefits: 'Dưỡng ẩm môi căng mọng, trị nứt nẻ và tạo sắc hồng hào tự nhiên cho đôi môi.',
        usage: 'Thoa trực tiếp lên môi bất cứ khi nào cảm thấy khô, hoặc thoa trước khi tô son màu.',
        stock: 120,
        isFeatured: true,
      },
      {
        name: 'Phấn phủ ngọc trai kiềm dầu',
        category: 'makeup',
        brand: 'Lá Xanh',
        price: 190000,
        oldPrice: 220000,
        images: ['https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=600'],
        description: 'Phấn phủ dạng bột khoáng mịn chiết xuất bột ngọc trai giúp giữ lớp trang điểm lâu trôi.',
        ingredients: 'Bột ngọc trai thiên nhiên, Silica khoáng, tinh bột ngô hữu cơ.',
        benefits: 'Kiềm dầu suốt 8 giờ, che lỗ chân lông to và tạo hiệu ứng da mịn màng, sáng khỏe.',
        usage: 'Dùng bông phấn hoặc cọ phủ một lớp mỏng đều lên da sau bước kem nền.',
        stock: 50,
        isFeatured: false,
      },
      {
        name: 'Dầu gội bồ kết vỏ bưởi ngăn rụng tóc',
        category: 'haircare',
        brand: 'Lá Xanh',
        price: 210000,
        oldPrice: 250000,
        images: ['https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?q=80&w=600'],
        description: 'Dầu gội thảo mộc truyền thống giúp phục hồi hư tổn và kích thích mọc tóc từ tinh dầu bưởi.',
        ingredients: 'Chiết xuất quả bồ kết cô đặc, tinh dầu vỏ bưởi da xanh, cỏ mần trầu, sả chanh.',
        benefits: 'Giảm gãy rụng tóc, sạch gàu ngứa, kích thích mọc tóc con và dưỡng tóc suôn mượt.',
        usage: 'Thoa lên tóc ướt, massage da đầu nhẹ nhàng trong 3 phút rồi xả lại bằng nước sạch.',
        stock: 80,
        isFeatured: true,
      },
      {
        name: 'Dầu xả hương nhu mượt tóc',
        category: 'haircare',
        brand: 'Lá Xanh',
        price: 190000,
        oldPrice: 230000,
        images: ['https://images.unsplash.com/photo-1519735797405-60298a10127e?q=80&w=600'],
        description: 'Dầu xả thảo dược thiên nhiên, giàu tinh dầu dưỡng giúp bảo vệ biểu bì tóc.',
        ingredients: 'Tinh dầu hương nhu, dầu argan, dầu olive, vitamin B5.',
        benefits: 'Dưỡng ẩm sâu cho ngọn tóc khô xơ, ngăn ngừa chẻ ngọn và giữ nếp tóc óng ả.',
        usage: 'Thoa lên phần thân và ngọn tóc sau khi gội. Để trong 2-3 phút rồi xả sạch.',
        stock: 80,
        isFeatured: false,
      },
      {
        name: 'Sữa tắm hoa sen trắng dịu da',
        category: 'bodycare',
        brand: 'Lá Xanh',
        price: 170000,
        oldPrice: 200000,
        images: ['https://images.unsplash.com/photo-1607006342411-9a337c688540?q=80&w=600'],
        description: 'Sữa tắm thảo mộc hương sen trắng dịu nhẹ giúp xua tan căng thẳng mệt mỏi.',
        ingredients: 'Chiết xuất cánh hoa sen trắng, tinh chất cám gạo, mật ong hoa nhãn.',
        benefits: 'Làm sạch tế bào chết nhẹ nhàng, dưỡng da cơ thể sáng mịn rạng rỡ và thư giãn tinh thần.',
        usage: 'Cho sữa tắm lên bông tắm, tạo bọt rồi thoa đều lên cơ thể. Tắm sạch lại với nước.',
        stock: 90,
        isFeatured: false,
      },
      {
        name: 'Kem dưỡng thể body bơ hạt mỡ',
        category: 'bodycare',
        brand: 'Lá Xanh',
        price: 230000,
        oldPrice: 270000,
        images: ['https://images.unsplash.com/photo-1617897903246-719242758050?q=80&w=600'],
        description: 'Kem body dưỡng ẩm sâu cho làn da khô xơ và nứt nẻ từ nguồn bơ Shea thô.',
        ingredients: 'Bơ hạt mỡ (Shea Butter) 20%, chiết xuất lô hội, dầu hạnh nhân ngọt.',
        benefits: 'Cung cấp độ ẩm dồi dào, tái tạo tế bào da chết, làm đều màu các vùng da sạm.',
        usage: 'Thoa đều lên toàn thân sau khi tắm, đặc biệt là các vùng da khô ráp như khuỷu tay, gót chân.',
        stock: 55,
        isFeatured: true,
      },
    ];

    const seededProducts = [];
    for (const p of productsData) {
      const slug = generateSlug(p.name);
      const product = await Product.create({
        ...p,
        slug,
      });
      seededProducts.push(product);
    }
    console.log(`Successfully seeded ${seededProducts.length} Products!`);

    // 3. Create Promotions (Coupons)
    console.log('Seeding Promotions...');
    const promotionsData = [
      {
        code: 'LAXANH10',
        description: 'Giảm 10% cho đơn hàng từ 200k, giảm tối đa 50k',
        discountType: 'percent',
        discountPercent: 10,
        minOrderValue: 200000,
        maxDiscount: 50000,
        usageLimit: 100,
        expiryDate: new Date('2026-12-31'),
        isActive: true,
      },
      {
        code: 'NEWUSER',
        description: 'Giảm 30k cho đơn hàng đầu tiên từ 150k',
        discountType: 'fixed',
        discountAmount: 30000,
        minOrderValue: 150000,
        usageLimit: 50,
        expiryDate: new Date('2026-12-31'),
        isActive: true,
      },
      {
        code: 'SUMMER50K',
        description: 'Giảm 50k cho đơn hàng từ 500k',
        discountType: 'fixed',
        discountAmount: 50000,
        minOrderValue: 500000,
        usageLimit: 200,
        expiryDate: new Date('2026-12-31'),
        isActive: true,
      },
    ];

    await Promotion.insertMany(promotionsData);
    console.log('Promotions seeded successfully!');

    // 4. Create a completed order for the user so they can submit feedbacks
    console.log('Seeding completed order...');
    const firstProduct = seededProducts[0];
    const orderItems = [
      {
        productId: firstProduct._id,
        name: firstProduct.name,
        image: firstProduct.images[0],
        price: firstProduct.price,
        quantity: 2,
        subtotal: firstProduct.price * 2,
      },
    ];

    const orderSubtotal = firstProduct.price * 2;
    const orderTotal = orderSubtotal + 30000; // 30,000 shipping fee

    const sampleOrder = await Order.create({
      orderCode: generateOrderCode(),
      userId: user._id,
      fullname: user.name,
      phone: user.phone,
      address: user.address,
      items: orderItems,
      subtotal: orderSubtotal,
      discountAmount: 0,
      shippingFee: 30000,
      totalAmount: orderTotal,
      couponCode: '',
      paymentMethod: 'cod',
      status: 'completed', // completed order to permit reviews
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
    });
    console.log('Completed order seeded!');

    // 5. Create Feedbacks for the first product
    console.log('Seeding Feedbacks...');
    
    // Approved Feedback 1
    await Feedback.create({
      userId: user._id,
      productId: firstProduct._id,
      orderId: sampleOrder._id,
      name: 'Nguyễn Văn Khách',
      email: 'khach@gmail.com',
      content: 'Sản phẩm dùng cực kỳ thích, cấp ẩm tốt mà không hề bết rít. Sẽ tiếp tục ủng hộ Lá Xanh!',
      rating: 5,
      status: 'approved',
      reply: 'Lá Xanh Cosmetics cảm ơn quý khách đã tin dùng sản phẩm. Chúc quý khách luôn xinh đẹp rạng ngời!',
      repliedBy: staff._id,
      repliedAt: new Date(),
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    });

    // Approved Feedback 2
    await Feedback.create({
      userId: user._id,
      productId: firstProduct._id,
      orderId: sampleOrder._id,
      name: 'Thanh Thảo',
      email: 'thanhthao@gmail.com',
      content: 'Mùi trà xanh tự nhiên rất dễ chịu, thích hợp dùng vào mùa hè.',
      rating: 4,
      status: 'approved',
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    });

    // Pending Feedback 3
    await Feedback.create({
      userId: user._id,
      productId: firstProduct._id,
      orderId: sampleOrder._id,
      name: 'Lê Minh',
      email: 'leminh@gmail.com',
      content: 'Shop chuẩn bị hàng nhanh, giao hàng đúng hẹn. Dùng thử thấy mát mịn.',
      rating: 5,
      status: 'pending',
      createdAt: new Date(),
    });

    // Recalculate stars for the product based on approved reviews (rating: 5 + 4 = 9 / 2 = 4.5)
    await recalculateProductRating(firstProduct._id);
    console.log('Feedbacks and product rating calculation seeded!');

    console.log('Database Seeding Completed Successfully! 🌱');
    process.exit(0);
  } catch (error) {
    console.error('Seeding process failed with error:', error);
    process.exit(1);
  }
};

seedData();
