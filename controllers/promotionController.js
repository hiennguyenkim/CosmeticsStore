const Promotion = require('../models/Promotion');

// Tạo mã khuyến mãi mới (chỉ Admin)
exports.createPromotion = async (req, res) => {
    try {
        const { code, discountPercent, description, expiryDate } = req.body;

        if (!code || !discountPercent || !expiryDate) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp mã code, phần trăm giảm và ngày hết hạn' });
        }

        const promoExists = await Promotion.findOne({ code: code.toUpperCase() });
        if (promoExists) {
            return res.status(400).json({ success: false, message: 'Mã giảm giá này đã tồn tại trên hệ thống' });
        }

        const promotion = await Promotion.create({
            code: code.toUpperCase(),
            discountPercent: Number(discountPercent),
            description: description || '',
            expiryDate: new Date(expiryDate)
        });

        res.status(201).json({
            success: true,
            message: 'Tạo mã khuyến mãi thành công!',
            promotion
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy danh sách các mã khuyến mãi (Mọi người có thể xem mã đang hoạt động)
exports.getPromotions = async (req, res) => {
    try {
        const promotions = await Promotion.find({ 
            isActive: true, 
            expiryDate: { $gt: new Date() } 
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            promotions
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Áp dụng mã giảm giá
exports.applyPromotion = async (req, res) => {
    try {
        const { code, totalAmount } = req.body;

        if (!code) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập mã giảm giá' });
        }

        const promotion = await Promotion.findOne({ code: code.toUpperCase() });

        if (!promotion) {
            return res.status(404).json({ success: false, message: 'Mã giảm giá không hợp lệ hoặc đã hết hạn' });
        }

        if (!promotion.isActive) {
            return res.status(400).json({ success: false, message: 'Mã giảm giá này đã bị tạm dừng hoạt động' });
        }

        if (new Date(promotion.expiryDate) < new Date()) {
            return res.status(400).json({ success: false, message: 'Mã giảm giá này đã quá hạn sử dụng' });
        }

        const discountValue = Math.round(Number(totalAmount) * (promotion.discountPercent / 100));
        const finalAmount = Number(totalAmount) - discountValue;

        res.status(200).json({
            success: true,
            message: `Áp dụng thành công! Bạn được giảm ${promotion.discountPercent}%`,
            discountPercent: promotion.discountPercent,
            discountValue,
            finalAmount
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
