const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'Vui lòng cung cấp mã giảm giá'],
        unique: true,
        uppercase: true,
        trim: true
    },
    discountPercent: {
        type: Number,
        default: 0,
        min: [0, 'Tối thiểu giảm 0%'],
        max: [100, 'Tối đa giảm 100%']
    },
    discountType: {
        type: String,
        enum: ['percent', 'fixed'],
        default: 'percent'
    },
    discountAmount: {
        type: Number,
        default: 0,
        min: [0, 'Số tiền giảm không hợp lệ']
    },
    minOrderValue: {
        type: Number,
        default: 0,
        min: [0, 'Giá trị đơn tối thiểu không hợp lệ']
    },
    maxDiscount: {
        type: Number,
        default: null
    },
    usageLimit: {
        type: Number,
        default: 100
    },
    usedCount: {
        type: Number,
        default: 0
    },
    description: {
        type: String,
        default: ''
    },
    expiryDate: {
        type: Date,
        required: [true, 'Vui lòng nhập ngày hết hạn']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Promotion', promotionSchema);
