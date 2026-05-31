const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Vui lòng nhập tên sản phẩm'],
        trim: true
    },
    category: {
        type: String,
        required: [true, 'Vui lòng chọn danh mục'],
        enum: ['duong-da', 'cham-soc-toc', 'duong-the', 'khac']
    },
    price: {
        type: Number,
        required: [true, 'Vui lòng nhập giá sản phẩm']
    },
    oldPrice: {
        type: Number,
        default: 0
    },
    image: {
        type: String,
        default: '/img/placeholder.jpg'
    },
    description: {
        type: String,
        default: ''
    },
    ingredients: {
        type: String,
        default: ''
    },
    benefits: {
        type: [String],
        default: []
    },
    stock: {
        type: Number,
        default: 100
    },
    stars: {
        type: Number,
        default: 5
    },
    reviewCount: {
        type: Number,
        default: 0
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Product', productSchema);
