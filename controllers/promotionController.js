const Promotion = require('../models/Promotion');

// Get all promotions [admin]
const getPromotions = async (req, res, next) => {
  try {
    const promotions = await Promotion.find().sort({ createdAt: -1 });
    res.json(promotions);
  } catch (error) {
    next(error);
  }
};

// Create a promotion [admin]
const createPromotion = async (req, res, next) => {
  try {
    const {
      code,
      description,
      discountType,
      discountPercent,
      discountAmount,
      minOrderValue,
      maxDiscount,
      usageLimit,
      expiryDate,
      isActive,
    } = req.body;

    if (!code || !discountType || !usageLimit || !expiryDate) {
      return res.status(400).json({ message: 'Code, discount type, usage limit, and expiry date are required' });
    }

    const exists = await Promotion.findOne({ code: code.toUpperCase() });
    if (exists) {
      return res.status(400).json({ message: 'Mã giảm giá này đã tồn tại' });
    }

    const promotion = await Promotion.create({
      code: code.toUpperCase(),
      description,
      discountType,
      discountPercent: discountType === 'percent' ? Number(discountPercent) : 0,
      discountAmount: discountType === 'fixed' ? Number(discountAmount) : 0,
      minOrderValue: Number(minOrderValue) || 0,
      maxDiscount: maxDiscount ? Number(maxDiscount) : undefined,
      usageLimit: Number(usageLimit),
      expiryDate: new Date(expiryDate),
      isActive: isActive !== undefined ? (isActive === 'true' || isActive === true) : true,
    });

    res.status(201).json({
      message: 'Tạo mã giảm giá thành công!',
      promotion,
    });
  } catch (error) {
    next(error);
  }
};

// Update a promotion [admin]
const updatePromotion = async (req, res, next) => {
  try {
    const {
      description,
      discountType,
      discountPercent,
      discountAmount,
      minOrderValue,
      maxDiscount,
      usageLimit,
      expiryDate,
      isActive,
    } = req.body;

    const promotion = await Promotion.findById(req.params.id);
    if (!promotion) {
      return res.status(404).json({ message: 'Mã giảm giá không tìm thấy' });
    }

    if (description !== undefined) promotion.description = description;
    if (discountType !== undefined) {
      promotion.discountType = discountType;
      if (discountType === 'percent') {
        promotion.discountPercent = Number(discountPercent) || 0;
        promotion.discountAmount = 0;
      } else if (discountType === 'fixed') {
        promotion.discountAmount = Number(discountAmount) || 0;
        promotion.discountPercent = 0;
      }
    }
    if (minOrderValue !== undefined) promotion.minOrderValue = Number(minOrderValue);
    if (maxDiscount !== undefined) promotion.maxDiscount = maxDiscount ? Number(maxDiscount) : undefined;
    if (usageLimit !== undefined) promotion.usageLimit = Number(usageLimit);
    if (expiryDate !== undefined) promotion.expiryDate = new Date(expiryDate);
    if (isActive !== undefined) promotion.isActive = isActive === 'true' || isActive === true;

    await promotion.save();
    res.json({
      message: 'Cập nhật mã giảm giá thành công!',
      promotion,
    });
  } catch (error) {
    next(error);
  }
};

// Delete a promotion [admin]
const deletePromotion = async (req, res, next) => {
  try {
    const promotion = await Promotion.findByIdAndDelete(req.params.id);
    if (!promotion) {
      return res.status(404).json({ message: 'Mã giảm giá không tìm thấy' });
    }
    res.json({ message: 'Xóa mã giảm giá thành công!' });
  } catch (error) {
    next(error);
  }
};

// Apply promotion to order
const applyPromotion = async (req, res, next) => {
  try {
    const { code, orderValue } = req.body;

    if (!code || orderValue === undefined) {
      return res.status(400).json({ message: 'Mã giảm giá và giá trị đơn hàng là bắt buộc' });
    }

    const promotion = await Promotion.findOne({ code: code.toUpperCase(), isActive: true });
    if (!promotion) {
      return res.status(404).json({ message: 'Mã giảm giá không hợp lệ hoặc đã hết hạn.' });
    }

    const now = new Date();
    if (promotion.expiryDate < now) {
      return res.status(400).json({ message: 'Mã giảm giá đã hết hạn sử dụng.' });
    }

    if (promotion.usedCount >= promotion.usageLimit) {
      return res.status(400).json({ message: 'Mã giảm giá đã hết lượt sử dụng.' });
    }

    const minVal = Number(promotion.minOrderValue) || 0;
    const subtotal = Number(orderValue);

    if (subtotal < minVal) {
      return res.status(400).json({
        message: `Đơn hàng phải từ ${minVal.toLocaleString()}đ trở lên để áp dụng mã này.`,
      });
    }

    let discountAmount = 0;
    if (promotion.discountType === 'percent') {
      discountAmount = (subtotal * promotion.discountPercent) / 100;
      if (promotion.maxDiscount && discountAmount > promotion.maxDiscount) {
        discountAmount = promotion.maxDiscount;
      }
    } else if (promotion.discountType === 'fixed') {
      discountAmount = promotion.discountAmount;
    }

    discountAmount = Math.min(discountAmount, subtotal);

    res.json({
      message: 'Áp dụng mã giảm giá thành công!',
      code: promotion.code,
      discountType: promotion.discountType,
      discountAmount,
      description: promotion.description,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  applyPromotion,
};
