const mongoose = require('mongoose');
const generateSlug = require('../utils/generateSlug');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Vui lòng nhập tên sản phẩm'],
        trim: true
    },
    slug: {
        type: String,
        lowercase: true,
        trim: true,
        index: true
    },
    brand: {
        type: String,
        default: 'Lá Xanh'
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
    images: {
        type: [String],
        default: []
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
    usage: {
        type: String,
        default: ''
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
    isActive: {
        type: Boolean,
        default: true
    },
    isFeatured: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

productSchema.pre('validate', function(next) {
    if (this.name && !this.slug) {
        this.slug = generateSlug(this.name);
    }

    if ((!this.images || this.images.length === 0) && this.image) {
        this.images = [this.image];
    }

    next();
});

module.exports = mongoose.model('Product', productSchema);
