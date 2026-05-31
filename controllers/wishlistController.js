const User = require('../models/User');
const Product = require('../models/Product');

exports.getWishlist = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).populate('wishlist');
        return res.status(200).json({
            success: true,
            wishlist: user.wishlist || []
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.toggleWishlist = async (req, res) => {
    try {
        const { productId } = req.body;
        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        const user = await User.findById(req.user._id);
        const hasItem = user.wishlist.some(item => item.toString() === productId);

        if (hasItem) {
            user.wishlist.pull(productId);
            await user.save();
            return res.status(200).json({ success: true, action: 'removed', message: 'Đã bỏ sản phẩm khỏi danh sách yêu thích' });
        }

        user.wishlist.addToSet(productId);
        await user.save();
        return res.status(200).json({ success: true, action: 'added', message: 'Đã thêm sản phẩm vào danh sách yêu thích' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
