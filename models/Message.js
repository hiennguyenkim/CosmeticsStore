const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    chatRoomId: {
        type: String,
        default: ''
    },
    senderName: {
        type: String,
        default: 'Khách hàng'
    },
    senderRole: {
        type: String,
        enum: ['customer', 'staff', 'admin', 'guest'],
        default: 'customer'
    },
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    receiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    content: {
        type: String,
        required: [true, 'Nội dung tin nhắn không được để trống']
    },
    type: {
        type: String,
        enum: ['chat', 'skin_consult', 'contact'],
        default: 'chat'
    },
    metadata: {
        skinType: String,
        skinConcern: String,
        skinGoals: String,
        budget: String,
        currentProducts: String,
        allergies: String,
        subject: String,
        contactName: String,
        contactEmail: String,
        contactPhone: String
    },
    isRead: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

messageSchema.index({ chatRoomId: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
