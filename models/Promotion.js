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
        required: [true, 'Vui lòng nhập tỷ lệ phần trăm giảm giá'],
        min: [1, 'Tối thiểu giảm 1%'],
        max: [100, 'Tối đa giảm 100%']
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
