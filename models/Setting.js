const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
    logoText: {
        type: String,
        default: 'LÁ XANH'
    },
    logoSubtext: {
        type: String,
        default: 'Mỹ phẩm Việt'
    },
    logoIcon: {
        type: String,
        default: '🌿'
    },
    address: {
        type: String,
        default: '31 Dịch Vọng Hậu, Cầu Giấy, TP.HN'
    },
    owner: {
        type: String,
        default: 'Giang Chít'
    },
    email: {
        type: String,
        default: 'laxanhcosmetics@gmail.com'
    },
    hotline: {
        type: String,
        default: '0336 332 232'
    },
    workingHours: {
        type: String,
        default: '08:00 - 22:00 mỗi ngày'
    },
    payments: {
        type: [String],
        default: ['VISA', 'MasterCard', 'Momo', 'ZaloPay', 'VNPay']
    },
    fanpageName: {
        type: String,
        default: 'Lá Xanh Cosmetics'
    },
    fanpageLikes: {
        type: String,
        default: '250K lượt thích'
    },
    fanpageLink: {
        type: String,
        default: 'https://facebook.com'
    },
    mapUrl: {
        type: String,
        default: 'https://www.google.com/maps?q=Cầu%20Giấy,%20Hà%20Nội&output=embed'
    }
}, { timestamps: true });

module.exports = mongoose.model('Setting', settingSchema);
