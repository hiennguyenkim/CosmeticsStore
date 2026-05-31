const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Promotion = require('../models/Promotion');
const AuditLog = require('../models/AuditLog');

const SHIPPING_FEE = 30000;

const calculateDiscount = (promotion, subtotalAmount) => {
    if (promotion.discountType === 'fixed') {
        return Math.min(promotion.discountAmount, subtotalAmount);
    }

    const rawDiscount = Math.round(subtotalAmount * (promotion.discountPercent / 100));
    if (promotion.maxDiscount) {
        return Math.min(rawDiscount, promotion.maxDiscount);
    }

    return rawDiscount;
};

const resolvePromotion = async (couponCode, subtotalAmount) => {
    if (!couponCode) {
        return { promotion: null, discountAmount: 0 };
    }

    const promotion = await Promotion.findOne({ code: couponCode.toUpperCase() });
    if (!promotion || !promotion.isActive || new Date(promotion.expiryDate) < new Date()) {
        const error = new Error('Mã giảm giá không hợp lệ hoặc đã hết hạn');
        error.statusCode = 400;
        throw error;
    }

    if (promotion.usedCount >= promotion.usageLimit) {
        const error = new Error('Mã giảm giá này đã hết lượt sử dụng');
        error.statusCode = 400;
        throw error;
    }

    if (subtotalAmount < promotion.minOrderValue) {
        const error = new Error(`Đơn hàng cần tối thiểu ${promotion.minOrderValue.toLocaleString('vi-VN')}đ để dùng mã này`);
        error.statusCode = 400;
        throw error;
    }

    return {
        promotion,
        discountAmount: calculateDiscount(promotion, subtotalAmount)
    };
};

const writeAuditLog = async ({ req, action, order, details }) => {
    try {
        if (!req.user) return;

        await AuditLog.create({
            executor: req.user._id,
            action,
            targetEntity: 'Order',
            entityId: order._id,
            details,
            ipAddress: req.ip
        });
    } catch (error) {
        console.error('Audit log failed:', error.message);
    }
};

exports.createOrder = async (req, res) => {
    try {
        const {
            fullname,
            phone,
            address,
            note = '',
            couponCode = '',
            paymentMethod = 'cod'
        } = req.body;

        if (!fullname || !phone || !address) {
            return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ họ tên, SĐT và địa chỉ giao hàng' });
        }

        const cart = await Cart.findOne({ userId: req.user._id }).populate({
            path: 'items.productId',
            model: 'Product'
        });

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ success: false, message: 'Giỏ hàng của bạn đang trống!' });
        }

        let subtotalAmount = 0;
        const orderItems = [];

        for (const item of cart.items) {
            const product = item.productId;
            if (!product) {
                return res.status(400).json({ success: false, message: 'Một sản phẩm trong giỏ hàng không còn tồn tại' });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `Sản phẩm "${product.name}" không đủ số lượng trong kho (Chỉ còn ${product.stock} sản phẩm)`
                });
            }

            const subtotal = product.price * item.quantity;
            subtotalAmount += subtotal;
            orderItems.push({
                productId: product._id,
                name: product.name,
                price: product.price,
                quantity: item.quantity,
                subtotal
            });
        }

        const { promotion, discountAmount } = await resolvePromotion(couponCode, subtotalAmount);
        const totalAmount = Math.max(0, subtotalAmount - discountAmount + SHIPPING_FEE);

        for (const item of cart.items) {
            await Product.findByIdAndUpdate(item.productId._id, {
                $inc: { stock: -item.quantity }
            });
        }

        if (promotion) {
            promotion.usedCount += 1;
            await promotion.save();
        }

        const order = await Order.create({
            userId: req.user._id,
            fullname,
            phone,
            address,
            items: orderItems,
            subtotalAmount,
            shippingFee: SHIPPING_FEE,
            discountAmount,
            couponCode: promotion ? promotion.code : '',
            paymentMethod,
            note,
            totalAmount,
            status: 'pending',
            statusHistory: [
                {
                    status: 'pending',
                    changedBy: req.user._id,
                    note: 'Khách hàng tạo đơn'
                }
            ]
        });

        cart.items = [];
        await cart.save();

        return res.status(201).json({
            success: true,
            message: 'Đặt hàng thành công!',
            orderId: order._id,
            order
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

exports.getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            orders
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate('userId', 'name email');
        if (!order) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
        }

        const isOwner = order.userId && order.userId._id.toString() === req.user._id.toString();
        const isStaffOrAdmin = req.user.role === 'staff' || req.user.role === 'admin';

        if (!isOwner && !isStaffOrAdmin) {
            return res.status(403).json({ success: false, message: 'Bạn không có quyền xem đơn hàng này' });
        }

        return res.status(200).json(order);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find().populate('userId', 'name email').sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            orders
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAllOrdersRaw = async (req, res) => {
    try {
        const orders = await Order.find().populate('userId', 'name email').sort({ createdAt: -1 });
        return res.status(200).json(orders);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateOrderStatus = async (req, res) => {
    try {
        const { status, cancelReason = '', staffNote = '' } = req.body;
        const validStatuses = ['pending', 'processing', 'shipping', 'completed', 'cancelled'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: 'Trạng thái đơn hàng không hợp lệ' });
        }

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
        }

        if (status === 'cancelled' && order.status !== 'cancelled') {
            for (const item of order.items) {
                await Product.findByIdAndUpdate(item.productId, {
                    $inc: { stock: item.quantity }
                });
            }
            order.cancelReason = cancelReason || staffNote || 'Hủy bởi nhân viên hệ thống';
        }

        order.status = status;
        order.statusHistory.push({
            status,
            changedBy: req.user._id,
            note: staffNote || cancelReason || 'Cập nhật trạng thái'
        });
        await order.save();

        await writeAuditLog({
            req,
            action: 'UPDATE_ORDER_STATUS',
            order,
            details: `Cập nhật trạng thái đơn hàng ${order.orderCode} thành ${status}`
        });

        return res.status(200).json({
            success: true,
            message: `Cập nhật trạng thái đơn hàng thành #${order.status.toUpperCase()} thành công`,
            order
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.cancelOrder = async (req, res) => {
    try {
        const { cancelReason = 'Khách hàng yêu cầu hủy đơn' } = req.body;
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
        }

        if (order.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Bạn không có quyền hủy đơn hàng này' });
        }

        if (order.status !== 'pending' && order.status !== 'processing') {
            return res.status(400).json({
                success: false,
                message: 'Không thể hủy đơn hàng này. Đơn hàng đang được giao hoặc đã hoàn thành.'
            });
        }

        for (const item of order.items) {
            await Product.findByIdAndUpdate(item.productId, {
                $inc: { stock: item.quantity }
            });
        }

        order.status = 'cancelled';
        order.cancelReason = cancelReason;
        order.statusHistory.push({
            status: 'cancelled',
            changedBy: req.user._id,
            note: cancelReason
        });
        await order.save();

        return res.status(200).json({
            success: true,
            message: 'Hủy đơn hàng thành công và đã hoàn kho!',
            order
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
