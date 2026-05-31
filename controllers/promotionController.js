const Promotion = require('../models/Promotion');

const parseBoolean = (value, fallback = true) => {
    if (value === undefined || value === null || value === '') return fallback;
    if (typeof value === 'boolean') return value;
    return value === 'true' || value === '1' || value === 1;
};

const normalizePromotionBody = (body) => {
    const discountType = body.discountType || 'percent';
    const discountPercent = Number(body.discountPercent) || 0;
    const discountAmount = Number(body.discountAmount) || 0;

    return {
        code: body.code ? body.code.toUpperCase() : '',
        discountType,
        discountPercent: discountType === 'percent' ? discountPercent : 0,
        discountAmount: discountType === 'fixed' ? discountAmount : 0,
        minOrderValue: Number(body.minOrderValue) || 0,
        maxDiscount: body.maxDiscount === undefined || body.maxDiscount === '' ? null : Number(body.maxDiscount),
        usageLimit: Number(body.usageLimit) || 100,
        description: body.description || '',
        expiryDate: body.expiryDate ? new Date(body.expiryDate) : null,
        isActive: parseBoolean(body.isActive, true)
    };
};

const calculateDiscount = (promotion, orderValue) => {
    if (promotion.discountType === 'fixed') {
        return Math.min(promotion.discountAmount, orderValue);
    }

    const rawDiscount = Math.round(orderValue * (promotion.discountPercent / 100));
    if (promotion.maxDiscount) {
        return Math.min(rawDiscount, promotion.maxDiscount);
    }

    return rawDiscount;
};

exports.createPromotion = async (req, res) => {
    try {
        const promoData = normalizePromotionBody(req.body);

        if (!promoData.code || !promoData.expiryDate) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp mã code và ngày hết hạn' });
        }

        if (promoData.discountType === 'percent' && promoData.discountPercent <= 0) {
            return res.status(400).json({ success: false, message: 'Phần trăm giảm giá phải lớn hơn 0' });
        }

        if (promoData.discountType === 'fixed' && promoData.discountAmount <= 0) {
            return res.status(400).json({ success: false, message: 'Số tiền giảm giá phải lớn hơn 0' });
        }

        const promoExists = await Promotion.findOne({ code: promoData.code });
        if (promoExists) {
            return res.status(400).json({ success: false, message: 'Mã giảm giá này đã tồn tại trên hệ thống' });
        }

        const promotion = await Promotion.create(promoData);

        return res.status(201).json({
            success: true,
            message: 'Tạo mã khuyến mãi thành công!',
            promotion
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getPromotions = async (req, res) => {
    try {
        const isAdminView = req.user && req.user.role === 'admin';
        const query = isAdminView
            ? {}
            : { isActive: true, expiryDate: { $gt: new Date() } };

        const promotions = await Promotion.find(query).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            promotions
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.applyPromotion = async (req, res) => {
    try {
        const { code } = req.body;
        const orderValue = Number(req.body.orderValue || req.body.totalAmount) || 0;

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

        if (promotion.usedCount >= promotion.usageLimit) {
            return res.status(400).json({ success: false, message: 'Mã giảm giá này đã hết lượt sử dụng' });
        }

        if (orderValue < promotion.minOrderValue) {
            return res.status(400).json({
                success: false,
                message: `Đơn hàng cần tối thiểu ${promotion.minOrderValue.toLocaleString('vi-VN')}đ để dùng mã này`
            });
        }

        const discountAmount = calculateDiscount(promotion, orderValue);
        const finalAmount = Math.max(0, orderValue - discountAmount);

        return res.status(200).json({
            success: true,
            code: promotion.code,
            message: `Áp dụng mã ${promotion.code} thành công!`,
            discountType: promotion.discountType,
            discountPercent: promotion.discountPercent,
            discountAmount,
            discountValue: discountAmount,
            finalAmount
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.updatePromotion = async (req, res) => {
    try {
        const promoData = normalizePromotionBody(req.body);
        const promotion = await Promotion.findById(req.params.id);

        if (!promotion) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
        }

        Object.assign(promotion, promoData);
        await promotion.save();

        return res.status(200).json({
            success: true,
            message: 'Cập nhật mã giảm giá thành công!',
            promotion
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.deletePromotion = async (req, res) => {
    try {
        const promotion = await Promotion.findByIdAndDelete(req.params.id);
        if (!promotion) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
        }

        return res.status(200).json({
            success: true,
            message: 'Xóa mã giảm giá thành công!'
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
