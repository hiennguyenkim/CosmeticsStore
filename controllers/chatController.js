const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');

// Gửi tin nhắn chat hỗ trợ
exports.sendMessage = async (req, res) => {
    try {
        const { content, receiverId, type, metadata, chatRoomId } = req.body;
        const senderId = req.user ? req.user._id : null;
        let senderRole = req.user ? req.user.role : 'guest';
        let senderName = req.user ? req.user.name : 'Khách vãng lai';

        if (!content) {
            return res.status(400).json({ success: false, message: 'Nội dung tin nhắn không được để trống' });
        }

        let resolvedChatRoomId = chatRoomId;
        let resolvedType = type || 'chat';

        if (senderRole === 'admin' || senderRole === 'staff') {
            if (!resolvedChatRoomId) {
                resolvedChatRoomId = receiverId ? receiverId.toString() : '';
            }
        } else if (senderRole === 'customer' || senderRole === 'user') {
            senderRole = 'customer'; // normalise
            resolvedChatRoomId = senderId.toString();
        } else {
            senderRole = 'guest';
            if (metadata && metadata.contactName) {
                senderName = metadata.contactName;
            }
            if (!resolvedChatRoomId) {
                const guestKey = (metadata && (metadata.contactPhone || metadata.contactEmail)) || 'random_' + Math.random().toString(36).substring(2, 10);
                resolvedChatRoomId = 'guest_' + guestKey;
            }
        }

        let targetReceiverId = receiverId;

        // Nếu người gửi là khách hàng thường (user), tự động chuyển tin nhắn cho nhân viên/admin
        if (senderRole === 'customer' || senderRole === 'guest') {
            // Tìm tài khoản nhân viên hoặc admin đầu tiên
            const supportStaff = await User.findOne({ role: { $in: ['staff', 'admin'] } });
            if (supportStaff) {
                targetReceiverId = supportStaff._id;
            }
        } else {
            // Nếu người gửi là Staff/Admin, bắt buộc phải có receiverId (khách hàng nhận)
            if (!targetReceiverId && resolvedChatRoomId && !resolvedChatRoomId.startsWith('guest_')) {
                targetReceiverId = resolvedChatRoomId;
            }
        }

        const message = await Message.create({
            chatRoomId: resolvedChatRoomId,
            senderName,
            senderRole,
            senderId,
            receiverId: targetReceiverId,
            content,
            type: resolvedType,
            metadata,
            isRead: false
        });

        // Tích hợp Socket.IO realtime
        const io = req.app.get('socketio');
        if (io) {
            if (targetReceiverId) io.to(targetReceiverId.toString()).emit('receive_message', message);
            if (senderId) io.to(senderId.toString()).emit('receive_message', message);
            io.to('staff_room').emit('receive_message', message);
        }

        res.status(201).json({
            success: true,
            message: 'Đã gửi tin nhắn thành công',
            chatMessage: message
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy lịch sử chat hỗ trợ
exports.getChatHistory = async (req, res) => {
    try {
        const currentUserId = req.user ? req.user._id : null;
        let customerId = req.params.userId;

        if (req.user) {
            // Nếu là khách hàng thường, chỉ được phép xem lịch sử chat của chính mình
            if (req.user.role === 'user' || req.user.role === 'customer') {
                customerId = currentUserId;
            } else {
                // Nhân viên/Admin xem lịch sử của khách hàng chỉ định
                if (!customerId) {
                    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp ID khách hàng' });
                }
            }
        } else {
            // Khách vãng lai (guest)
            if (!customerId) {
                return res.status(400).json({ success: false, message: 'Vui lòng cung cấp ID cuộc trò chuyện khách vãng lai' });
            }
        }

        // Tìm tất cả các tin nhắn theo chatRoomId hoặc sender/receiver (tránh CastError khi ID là chuỗi không hợp lệ của khách vãng lai)
        let query = {};
        if (mongoose.isValidObjectId(customerId)) {
            query = {
                $or: [
                    { chatRoomId: customerId.toString() },
                    { senderId: customerId, receiverId: currentUserId },
                    { senderId: currentUserId, receiverId: customerId }
                ]
            };
        } else {
            query = { chatRoomId: customerId.toString() };
        }

        const chatHistory = await Message.find(query).sort({ createdAt: 1 });

        // Đánh dấu đã đọc đối với các tin nhắn gửi đến người nhận hiện tại (tránh CastError khi ID là chuỗi không hợp lệ)
        if (currentUserId) {
            let readQuery = {};
            if (mongoose.isValidObjectId(customerId)) {
                readQuery = { senderId: customerId, receiverId: currentUserId, isRead: false };
            } else {
                readQuery = { chatRoomId: customerId.toString(), senderId: null, isRead: false };
            }
            await Message.updateMany(readQuery, { isRead: true });
        }

        res.status(200).json({
            success: true,
            count: chatHistory.length,
            chatHistory
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getMessages = async (req, res) => {
    try {
        const currentUserId = req.user._id;
        const counterpartId = req.query.with;

        if (!counterpartId) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp người cần xem hội thoại' });
        }

        let query = {};
        let readQuery = {};
        if (mongoose.isValidObjectId(counterpartId)) {
            query = {
                $or: [
                    { chatRoomId: counterpartId },
                    { senderId: currentUserId, receiverId: counterpartId },
                    { senderId: counterpartId, receiverId: currentUserId }
                ]
            };
            readQuery = { senderId: counterpartId, receiverId: currentUserId, isRead: false };
        } else {
            query = { chatRoomId: counterpartId };
            readQuery = { chatRoomId: counterpartId, senderId: null, isRead: false };
        }

        const messages = await Message.find(query).sort({ createdAt: 1 });
        await Message.updateMany(readQuery, { isRead: true });

        return res.status(200).json(messages.map(msg => ({
            ...msg.toObject(),
            senderId: msg.senderId ? msg.senderId.toString() : null,
            receiverId: msg.receiverId ? msg.receiverId.toString() : null
        })));
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getStaffList = async (req, res) => {
    try {
        const staffList = await User.find({
            role: { $in: ['staff', 'admin'] },
            status: 'active'
        }).select('name email role');

        return res.status(200).json(staffList);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.markMessagesRead = async (req, res) => {
    try {
        const senderId = req.body.senderId || req.body.customerId;
        if (!senderId) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp người gửi cần đánh dấu đã đọc' });
        }

        let query = {};
        if (mongoose.isValidObjectId(senderId)) {
            query = { senderId, receiverId: req.user._id, isRead: false };
        } else {
            query = { chatRoomId: senderId, senderId: null, isRead: false };
        }

        await Message.updateMany(query, { isRead: true });

        return res.status(200).json({ success: true, message: 'Đã đánh dấu tin nhắn là đã đọc' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy danh sách các cuộc trò chuyện đang hoạt động (Chỉ dành cho Staff / Admin)
exports.getActiveChats = async (req, res) => {
    try {
        // Lấy tất cả tin nhắn và xếp theo thứ tự mới nhất
        const messages = await Message.find()
            .populate('senderId receiverId', 'name email role')
            .sort({ createdAt: -1 });

        const activeChatsMap = {};

        messages.forEach(msg => {
            let customerId = msg.chatRoomId;
            let customerName = msg.senderName;
            let customerEmail = '';

            // Xác định ai là khách hàng trong cuộc hội thoại
            let customerUser = null;
            if (msg.senderId && msg.senderId.role === 'user') {
                customerUser = msg.senderId;
            } else if (msg.receiverId && msg.receiverId.role === 'user') {
                customerUser = msg.receiverId;
            }

            if (customerUser) {
                customerId = customerUser._id.toString();
                customerName = customerUser.name;
                customerEmail = customerUser.email;
            }

            if (!customerId) return;

            if (!activeChatsMap[customerId]) {
                activeChatsMap[customerId] = {
                    customer: {
                        _id: customerId,
                        id: customerId,
                        name: customerName,
                        email: customerEmail,
                        isGuest: !customerUser
                    },
                    lastMessage: msg.content,
                    timestamp: msg.createdAt,
                    unreadCount: 0
                };
            }
        });

        const activeChats = Object.values(activeChatsMap);
        for (const chat of activeChats) {
            let unreadQuery = {};
            if (mongoose.isValidObjectId(chat.customer.id)) {
                unreadQuery = {
                    $or: [
                        { chatRoomId: chat.customer.id, isRead: false, senderRole: { $in: ['customer', 'guest', 'user'] } },
                        { senderId: chat.customer.id, isRead: false }
                    ]
                };
            } else {
                unreadQuery = { chatRoomId: chat.customer.id, isRead: false, senderRole: { $in: ['customer', 'guest', 'user'] } };
            }
            chat.unreadCount = await Message.countDocuments(unreadQuery);
        }

        activeChats.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        res.status(200).json({
            success: true,
            activeChats
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getConversations = async (req, res) => {
    try {
        const messages = await Message.find()
            .populate('senderId receiverId', 'name email role')
            .sort({ createdAt: -1 });

        const activeChatsMap = {};

        messages.forEach(msg => {
            let customerId = msg.chatRoomId;
            let customerName = msg.senderName;
            let customerEmail = '';

            let customerUser = null;
            if (msg.senderId && msg.senderId.role === 'user') {
                customerUser = msg.senderId;
            } else if (msg.receiverId && msg.receiverId.role === 'user') {
                customerUser = msg.receiverId;
            }

            if (customerUser) {
                customerId = customerUser._id.toString();
                customerName = customerUser.name;
                customerEmail = customerUser.email;
            }

            if (!customerId) return;

            if (!activeChatsMap[customerId]) {
                activeChatsMap[customerId] = {
                    customer: {
                        _id: customerId,
                        id: customerId,
                        name: customerName,
                        email: customerEmail,
                        isGuest: !customerUser
                    },
                    lastMessage: {
                        content: msg.content,
                        createdAt: msg.createdAt
                    },
                    timestamp: msg.createdAt,
                    unreadCount: 0
                };
            }
        });

        const conversations = Object.values(activeChatsMap);
        for (const conversation of conversations) {
            let unreadQuery = {};
            if (mongoose.isValidObjectId(conversation.customer._id)) {
                unreadQuery = {
                    $or: [
                        { chatRoomId: conversation.customer._id, isRead: false, senderRole: { $in: ['customer', 'guest', 'user'] } },
                        { senderId: conversation.customer._id, receiverId: req.user._id, isRead: false }
                    ]
                };
            } else {
                unreadQuery = { chatRoomId: conversation.customer._id, isRead: false, senderRole: { $in: ['customer', 'guest', 'user'] } };
            }
            conversation.unreadCount = await Message.countDocuments(unreadQuery);
        }

        conversations.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        return res.status(200).json(conversations);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy danh sách yêu cầu tư vấn cho Admin
exports.getAdminConsultations = async (req, res) => {
    try {
        const consultations = await Message.find({ type: 'skin_consult' }).sort({ createdAt: -1 });
        return res.status(200).json({ success: true, consultations });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy danh sách liên hệ cho Admin
exports.getAdminContacts = async (req, res) => {
    try {
        const contacts = await Message.find({ type: 'contact' }).sort({ createdAt: -1 });
        return res.status(200).json({ success: true, contacts });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

