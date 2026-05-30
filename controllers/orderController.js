const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Promotion = require('../models/Promotion');
const generateOrderCode = require('../utils/generateOrderCode');

// Create a new order
const createOrder = async (req, res, next) => {
  try {
    const { fullname, phone, address, note, couponCode, paymentMethod } = req.body;

    if (!fullname || !phone || !address) {
      return res.status(400).json({ message: 'fullname, phone, and address are required' });
    }

    // Get cart
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Giỏ hàng đang trống. Không thể đặt hàng.' });
    }

    // Check stock for all items
    for (const item of cart.items) {
      const product = await Product.findById(item.productId);
      if (!product || !product.isActive) {
        return res.status(400).json({ message: `Sản phẩm ${item.name} không khả dụng` });
      }
      if (product.stock < item.quantity) {
        return res.status(400).json({ message: `Sản phẩm ${item.name} không đủ hàng trong kho (Còn lại: ${product.stock})` });
      }
    }

    // Calculate subtotal
    const subtotal = cart.items.reduce((sum, item) => sum + item.subtotal, 0);

    // Apply Coupon if provided
    let discountAmount = 0;
    let validCoupon = null;

    if (couponCode) {
      const promotion = await Promotion.findOne({ code: couponCode.toUpperCase(), isActive: true });
      if (!promotion) {
        return res.status(400).json({ message: 'Mã giảm giá không tồn tại hoặc đã bị vô hiệu hóa' });
      }

      // Validate promotion
      const now = new Date();
      if (promotion.expiryDate && promotion.expiryDate < now) {
        return res.status(400).json({ message: 'Mã giảm giá đã hết hạn' });
      }
      if (promotion.usedCount >= promotion.usageLimit) {
        return res.status(400).json({ message: 'Mã giảm giá đã hết lượt sử dụng' });
      }
      if (subtotal < promotion.minOrderValue) {
        return res.status(400).json({ message: `Đơn hàng chưa đạt giá trị tối thiểu để áp dụng mã này (Tối thiểu: ${promotion.minOrderValue.toLocaleString()}đ)` });
      }

      // Calculate discount
      if (promotion.discountType === 'percent') {
        discountAmount = (subtotal * promotion.discountPercent) / 100;
        if (promotion.maxDiscount && discountAmount > promotion.maxDiscount) {
          discountAmount = promotion.maxDiscount;
        }
      } else if (promotion.discountType === 'fixed') {
        discountAmount = promotion.discountAmount;
      }

      discountAmount = Math.min(discountAmount, subtotal); // Don't exceed subtotal
      validCoupon = promotion;
    }

    const shippingFee = Number(process.env.SHIPPING_FEE) || 30000;
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);
    const orderCode = generateOrderCode();

    // Deduct Stock and update Promotion used count
    for (const item of cart.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: -item.quantity },
      });
    }

    if (validCoupon) {
      validCoupon.usedCount += 1;
      await validCoupon.save();
    }

    // Create Order
    const order = await Order.create({
      orderCode,
      userId: req.user._id,
      fullname,
      phone,
      address,
      note,
      items: cart.items.map(item => ({
        productId: item.productId,
        name: item.name,
        image: item.image,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.subtotal,
      })),
      subtotal,
      discountAmount,
      shippingFee,
      totalAmount,
      couponCode: couponCode ? couponCode.toUpperCase() : '',
      paymentMethod: paymentMethod || 'cod',
      status: 'pending',
    });

    // Clear cart
    cart.items = [];
    await cart.save();

    res.status(201).json({
      message: 'Đặt hàng thành công!',
      order,
    });
  } catch (error) {
    next(error);
  }
};

// Get all orders (staff/admin)
const getOrders = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { orderCode: { $regex: search, $options: 'i' } },
        { fullname: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const orders = await Order.find(query).sort({ createdAt: -1 }).populate('userId', 'name email');
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

// Get my orders (current user)
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

// Get order by ID
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('userId', 'name email');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check ownership or role
    const isOwner = order.userId._id.toString() === req.user._id.toString() || order.userId.toString() === req.user._id.toString();
    const isEmployee = req.user.role === 'staff' || req.user.role === 'admin';

    if (!isOwner && !isEmployee) {
      return res.status(403).json({ message: 'Access denied. You do not own this order.' });
    }

    res.json(order);
  } catch (error) {
    next(error);
  }
};

// Update order status (staff/admin)
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, cancelReason } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const oldStatus = order.status;

    // Prevent updates on completed or already cancelled orders
    if (oldStatus === 'completed') {
      return res.status(400).json({ message: 'Đơn hàng đã hoàn thành, không thể thay đổi trạng thái.' });
    }
    if (oldStatus === 'cancelled') {
      return res.status(400).json({ message: 'Đơn hàng đã bị hủy, không thể thay đổi trạng thái.' });
    }

    // If changing to cancelled, restore stock levels
    if (status === 'cancelled' && oldStatus !== 'cancelled') {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.quantity },
        });
      }
      order.cancelReason = cancelReason || 'Hủy bởi nhân viên hệ thống';
      order.handledBy = req.user._id;
    }

    order.status = status;
    order.handledBy = req.user._id;
    await order.save();

    res.json({
      message: `Cập nhật trạng thái đơn hàng thành công sang: ${status}`,
      order,
    });
  } catch (error) {
    next(error);
  }
};

// Cancel order (customer - pending only)
const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Verify ownership
    if (order.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Bạn không có quyền hủy đơn hàng này.' });
    }

    // Customer can only cancel pending orders
    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận (pending).' });
    }

    // Restore stock level
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity },
      });
    }

    order.status = 'cancelled';
    order.cancelReason = req.body.cancelReason || 'Khách hàng chủ động hủy';
    order.handledBy = req.user._id;
    await order.save();

    res.json({
      message: 'Hủy đơn hàng thành công.',
      order,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
};
