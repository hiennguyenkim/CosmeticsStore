const Cart = require('../models/Cart');
const Product = require('../models/Product');

const getOrCreateCart = async (userId) => {
    let cart = await Cart.findOne({ userId }).populate({
        path: 'items.productId',
        model: 'Product',
        select: 'name price image images stock category oldPrice'
    });

    if (!cart) {
        cart = await Cart.create({ userId, items: [] });
        cart = await Cart.findOne({ userId }).populate({
            path: 'items.productId',
            model: 'Product',
            select: 'name price image images stock category oldPrice'
        });
    }

    return cart;
};

const toCartPayload = (cart) => ({
    id: cart._id,
    userId: cart.userId,
    items: cart.items.map(item => {
        if (!item.productId) return null;

        const product = item.productId;
        const image = product.image || (product.images && product.images[0]) || '/img/placeholder.jpg';

        return {
            productId: product._id.toString(),
            name: product.name,
            price: product.price,
            image,
            images: product.images && product.images.length > 0 ? product.images : [image],
            stock: product.stock,
            category: product.category,
            oldPrice: product.oldPrice,
            quantity: item.quantity,
            subtotal: product.price * item.quantity
        };
    }).filter(Boolean)
});

const sendCart = (res, cart) => {
    const payload = toCartPayload(cart);

    return res.status(200).json({
        success: true,
        cart: payload,
        ...payload
    });
};

exports.getCart = async (req, res) => {
    try {
        const cart = await getOrCreateCart(req.user._id);
        return sendCart(res, cart);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.addToCart = async (req, res) => {
    try {
        const { productId, quantity } = req.body;
        const qty = Number(quantity) || 1;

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

        const itemIndex = cart.items.findIndex(item => item.productId.toString() === productId);

        if (itemIndex > -1) {
            const newQty = cart.items[itemIndex].quantity + qty;
            if (product.stock < newQty) {
                return res.status(400).json({ success: false, message: `Không thể thêm. Tổng số lượng vượt quá tồn kho (${product.stock})` });
            }
            cart.items[itemIndex].quantity = newQty;
        } else {
            cart.items.push({ productId, quantity: qty });
        }

        cart.updatedAt = Date.now();
        await cart.save();

        const populatedCart = await getOrCreateCart(req.user._id);
        const payload = toCartPayload(populatedCart);

        return res.status(200).json({
            success: true,
            message: 'Đã thêm sản phẩm vào giỏ hàng thành công',
            itemCount: payload.items.reduce((total, item) => total + item.quantity, 0),
            cart: payload,
            ...payload
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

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

        const populatedCart = await getOrCreateCart(req.user._id);
        return sendCart(res, populatedCart);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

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

        const populatedCart = await getOrCreateCart(req.user._id);
        return sendCart(res, populatedCart);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.clearCart = async (req, res) => {
    try {
        const cart = await getOrCreateCart(req.user._id);
        cart.items = [];
        cart.updatedAt = Date.now();
        await cart.save();

        const populatedCart = await getOrCreateCart(req.user._id);
        return sendCart(res, populatedCart);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
