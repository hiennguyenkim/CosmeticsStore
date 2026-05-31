const mongoose = require('mongoose');
const generateOrderCode = require('../utils/generateOrderCode');

const orderSchema = new mongoose.Schema({
    orderCode: {
        type: String,
        unique: true,
        default: generateOrderCode
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    fullname: {
        type: String,
        required: [true, 'Họ và tên người nhận là bắt buộc']
    },
    phone: {
        type: String,
        required: [true, 'Số điện thoại là bắt buộc']
    },
    address: {
        type: String,
        required: [true, 'Địa chỉ nhận hàng là bắt buộc']
    },
    items: [
        {
            productId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Product',
                required: true
            },
            name: {
                type: String,
                required: true
            },
            price: {
                type: Number,
                required: true
            },
            quantity: {
                type: Number,
                required: true,
                min: 1
            },
            subtotal: {
                type: Number,
                default: 0
            }
        }
    ],
    totalAmount: {
        type: Number,
        required: true
    },
    subtotalAmount: {
        type: Number,
        default: 0
    },
    shippingFee: {
        type: Number,
        default: 30000
    },
    discountAmount: {
        type: Number,
        default: 0
    },
    couponCode: {
        type: String,
        default: ''
    },
    paymentMethod: {
        type: String,
        enum: ['cod', 'bank_transfer'],
        default: 'cod'
    },
    note: {
        type: String,
        default: ''
    },
    cancelReason: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['pending', 'processing', 'shipping', 'completed', 'cancelled'],
        default: 'pending'
    },
    statusHistory: [
        {
            status: String,
            changedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            note: String,
            changedAt: {
                type: Date,
                default: Date.now
            }
        }
    ],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Order', orderSchema);
