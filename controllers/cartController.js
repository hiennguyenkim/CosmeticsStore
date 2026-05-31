const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Lấy giỏ hàng của người dùng hiện tại
exports.getCart = async (req, res) => {
    try {
        let cart = await Cart.findOne({ userId: req.user._id }).populate({
            path: 'items.productId',
            model: 'Product',
            select: 'name price image stock category oldPrice'
        });

        // Nếu người dùng chưa có giỏ hàng, tự động tạo mới giỏ hàng trống
        if (!cart) {
            cart = await Cart.create({ userId: req.user._id, items: [] });
        }

        res.status(200).json({
            success: true,
            cart: {
                id: cart._id,
                userId: cart.userId,
                items: cart.items.map(item => {
                    if (!item.productId) return null;
                    return {
                        productId: item.productId._id,
                        name: item.productId.name,
                        price: item.productId.price,
                        image: item.productId.image,
                        stock: item.productId.stock,
                        category: item.productId.category,
                        quantity: item.quantity,
                        subtotal: item.productId.price * item.quantity
                    };
                }).filter(item => item !== null)
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Thêm sản phẩm vào giỏ hàng
exports.addToCart = async (req, res) => {
    try {
        const { productId, quantity } = req.body;
        const qty = Number(quantity) || 1;

        // Kiểm tra xem sản phẩm có tồn tại và còn hàng không
        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        if (product.stock < qty) {
            return res.status(400).json({ success: false, message: `Sản phẩm chỉ còn ${product.stock} sản phẩm trong kho` });
        }

        let cart = await Cart.findOne({ userId: req.user._id });
        if (!cart) {
            cart = await Cart.create({ userId: req.user._id, items: [] });
        }

        // Kiểm tra xem sản phẩm đã có trong giỏ hàng chưa
        const itemIndex = cart.items.findIndex(item => item.productId.toString() === productId);

        if (itemIndex > -1) {
            // Nếu đã có, tăng số lượng
            const newQty = cart.items[itemIndex].quantity + qty;
            if (product.stock < newQty) {
                return res.status(400).json({ success: false, message: `Không thể thêm. Tổng số lượng vượt quá tồn kho (${product.stock})` });
            }
            cart.items[itemIndex].quantity = newQty;
        } else {
            // Nếu chưa có, thêm mới
            cart.items.push({ productId, quantity: qty });
        }

        cart.updatedAt = Date.now();
        await cart.save();

        res.status(200).json({
            success: true,
            message: 'Đã thêm sản phẩm vào giỏ hàng thành công',
            itemCount: cart.items.reduce((total, item) => total + item.quantity, 0)
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Cập nhật số lượng sản phẩm trong giỏ hàng
exports.updateCartItemQuantity = async (req, res) => {
    try {
        const { productId, quantity } = req.body;
        const qty = Number(quantity);

        if (qty < 1) {
            return res.status(400).json({ success: false, message: 'Số lượng tối thiểu là 1' });
        }

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        if (product.stock < qty) {
            return res.status(400).json({ success: false, message: `Kho chỉ còn ${product.stock} sản phẩm` });
        }

        const cart = await Cart.findOne({ userId: req.user._id });
        if (!cart) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng của bạn' });
        }

        const itemIndex = cart.items.findIndex(item => item.productId.toString() === productId);
        if (itemIndex === -1) {
            return res.status(404).json({ success: false, message: 'Sản phẩm không có trong giỏ hàng' });
        }

        cart.items[itemIndex].quantity = qty;
        cart.updatedAt = Date.now();
        await cart.save();

        res.status(200).json({
            success: true,
            message: 'Đã cập nhật số lượng thành công'
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Xóa sản phẩm khỏi giỏ hàng
exports.removeCartItem = async (req, res) => {
    try {
        const { productId } = req.params;

        const cart = await Cart.findOne({ userId: req.user._id });
        if (!cart) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng của bạn' });
        }

        cart.items = cart.items.filter(item => item.productId.toString() !== productId);
        cart.updatedAt = Date.now();
        await cart.save();

        res.status(200).json({
            success: true,
            message: 'Đã xóa sản phẩm khỏi giỏ hàng'
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
