const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Tạo đơn hàng mới từ giỏ hàng hiện tại
exports.createOrder = async (req, res) => {
    try {
        const { fullname, phone, address } = req.body;

        if (!fullname || !phone || !address) {
            return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ họ tên, SĐT và địa chỉ giao hàng' });
        }

        // Lấy giỏ hàng của người dùng
        const cart = await Cart.findOne({ userId: req.user._id }).populate({
            path: 'items.productId',
            model: 'Product'
        });

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ success: false, message: 'Giỏ hàng của bạn đang trống!' });
        }

        let totalAmount = 0;
        const orderItems = [];

        // Kiểm tra tồn kho và tính tổng tiền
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

            totalAmount += product.price * item.quantity;
            orderItems.push({
                productId: product._id,
                name: product.name,
                price: product.price,
                quantity: item.quantity
            });
        }

        // Trừ số lượng trong kho của từng sản phẩm
        for (const item of cart.items) {
            await Product.findByIdAndUpdate(item.productId._id, {
                $inc: { stock: -item.quantity }
            });
        }

        // Tạo đơn hàng mới trong MongoDB
        const order = await Order.create({
            userId: req.user._id,
            fullname,
            phone,
            address,
            items: orderItems,
            totalAmount,
            status: 'pending'
        });

        // Xóa giỏ hàng sau khi đặt hàng thành công
        cart.items = [];
        await cart.save();

        res.status(201).json({
            success: true,
            message: 'Đặt hàng thành công!',
            orderId: order._id,
            order
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy lịch sử đơn hàng cá nhân (Khách hàng)
exports.getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            orders
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy tất cả đơn hàng (Nhân viên / Admin)
exports.getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find().populate('userId', 'name email').sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            orders
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Cập nhật trạng thái đơn hàng (Nhân viên / Admin)
exports.updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['pending', 'processing', 'shipping', 'completed', 'cancelled'];
        
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: 'Trạng thái đơn hàng không hợp lệ' });
        }

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
        }

        // Nếu trạng thái đổi sang cancelled (hủy đơn bởi staff), trả lại số lượng kho
        if (status === 'cancelled' && order.status !== 'cancelled') {
            for (const item of order.items) {
                await Product.findByIdAndUpdate(item.productId, {
                    $inc: { stock: item.quantity }
                });
            }
        }

        order.status = status;
        await order.save();

        res.status(200).json({
            success: true,
            message: `Cập nhật trạng thái đơn hàng thành #${order.status.toUpperCase()} thành công`,
            order
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Hủy đơn hàng (Chính chủ khách hàng)
exports.cancelOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
        }

        // Kiểm tra quyền sở hữu đơn hàng
        if (order.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Bạn không có quyền hủy đơn hàng này' });
        }

        // Chỉ cho phép hủy đơn nếu ở trạng thái pending hoặc processing
        if (order.status !== 'pending' && order.status !== 'processing') {
            return res.status(400).json({ 
                success: false, 
                message: 'Không thể hủy đơn hàng này. Đơn hàng đang được giao hoặc đã hoàn thành.' 
            });
        }

        // Trả lại số lượng tồn kho sản phẩm
        for (const item of order.items) {
            await Product.findByIdAndUpdate(item.productId, {
                $inc: { stock: item.quantity }
            });
        }

        order.status = 'cancelled';
        await order.save();

        res.status(200).json({
            success: true,
            message: 'Hủy đơn hàng thành công và đã hoàn kho!',
            order
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
