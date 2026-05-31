const Message = require('../models/Message');
const User = require('../models/User');

// Gửi tin nhắn chat hỗ trợ
exports.sendMessage = async (req, res) => {
    try {
        const { content, receiverId } = req.body;
        const senderId = req.user._id;

        if (!content) {
            return res.status(400).json({ success: false, message: 'Nội dung tin nhắn không được để trống' });
        }

        let targetReceiverId = receiverId;

        // Nếu người gửi là khách hàng thường (user), tự động chuyển tin nhắn cho nhân viên/admin
        if (req.user.role === 'user') {
            // Tìm tài khoản nhân viên hoặc admin đầu tiên
            const supportStaff = await User.findOne({ role: { $in: ['staff', 'admin'] } });
            if (!supportStaff) {
                return res.status(500).json({ success: false, message: 'Hiện tại không có nhân viên trực hỗ trợ' });
            }
            targetReceiverId = supportStaff._id;
        } else {
            // Nếu người gửi là Staff/Admin, bắt buộc phải có receiverId (khách hàng nhận)
            if (!targetReceiverId) {
                return res.status(400).json({ success: false, message: 'Vui lòng cung cấp ID khách hàng nhận tin nhắn' });
            }
        }

        const message = await Message.create({
            senderId,
            receiverId: targetReceiverId,
            content
        });

        // Tích hợp Socket.IO realtime
        const io = req.app.get('socketio');
        if (io) {
            io.to(targetReceiverId.toString()).emit('receive_message', message);
            io.to(senderId.toString()).emit('receive_message', message);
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
        const currentUserId = req.user._id;
        let customerId = req.params.userId;

        // Nếu là khách hàng thường, chỉ được phép xem lịch sử chat của chính mình
        if (req.user.role === 'user') {
            customerId = currentUserId;
        } else {
            // Nhân viên/Admin xem lịch sử của khách hàng chỉ định
            if (!customerId) {
                return res.status(400).json({ success: false, message: 'Vui lòng cung cấp ID khách hàng' });
            }
        }

        // Tìm tất cả các tin nhắn qua lại giữa khách hàng đó và các tài khoản staff/admin
        // Lấy danh sách ID của toàn bộ staff/admin
        const staffList = await User.find({ role: { $in: ['staff', 'admin'] } }).select('_id');
        const staffIds = staffList.map(s => s._id);

        const chatHistory = await Message.find({
            $or: [
                { senderId: customerId, receiverId: { $in: staffIds } },
                { senderId: { $in: staffIds }, receiverId: customerId }
            ]
        }).sort({ createdAt: 1 }); // Xếp tin nhắn từ cũ đến mới để hiển thị dạng hội thoại

        // Đánh dấu đã đọc đối với các tin nhắn gửi đến người nhận hiện tại
        await Message.updateMany(
            { senderId: customerId, receiverId: currentUserId, isRead: false },
            { isRead: true }
        );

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

        const messages = await Message.find({
            $or: [
                { senderId: currentUserId, receiverId: counterpartId },
                { senderId: counterpartId, receiverId: currentUserId }
            ]
        }).sort({ createdAt: 1 });

        await Message.updateMany(
            { senderId: counterpartId, receiverId: currentUserId, isRead: false },
            { isRead: true }
        );

        return res.status(200).json(messages.map(msg => ({
            ...msg.toObject(),
            senderId: msg.senderId.toString(),
            receiverId: msg.receiverId.toString()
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

        await Message.updateMany(
            { senderId, receiverId: req.user._id, isRead: false },
            { isRead: true }
        );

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
            if (!msg.senderId || !msg.receiverId) return;

            // Xác định ai là khách hàng (role = 'user') trong cuộc hội thoại
            let customer = null;
            if (msg.senderId.role === 'user') {
                customer = msg.senderId;
            } else if (msg.receiverId.role === 'user') {
                customer = msg.receiverId;
            }

            if (customer && !activeChatsMap[customer._id]) {
                activeChatsMap[customer._id] = {
                    customer: {
                        _id: customer._id,
                        id: customer._id,
                        name: customer.name,
                        email: customer.email
                    },
                    lastMessage: msg.content,
                    timestamp: msg.createdAt,
                    unreadCount: 0 // Sẽ đếm số lượng tin nhắn chưa đọc bên dưới
                };
            }
        });

        // Đếm tin nhắn chưa đọc gửi từ khách hàng đến staff/admin
        const activeChats = Object.values(activeChatsMap);
        for (const chat of activeChats) {
            const unreadCount = await Message.countDocuments({
                senderId: chat.customer.id,
                isRead: false
            });
            chat.unreadCount = unreadCount;
        }

        // Sắp xếp các cuộc trò chuyện có tin nhắn mới nhất lên đầu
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
            if (!msg.senderId || !msg.receiverId) return;

            let customer = null;
            if (msg.senderId.role === 'user') {
                customer = msg.senderId;
            } else if (msg.receiverId.role === 'user') {
                customer = msg.receiverId;
            }

            if (customer && !activeChatsMap[customer._id]) {
                activeChatsMap[customer._id] = {
                    customer: {
                        _id: customer._id,
                        id: customer._id,
                        name: customer.name,
                        email: customer.email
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
            conversation.unreadCount = await Message.countDocuments({
                senderId: conversation.customer._id,
                receiverId: req.user._id,
                isRead: false
            });
        }

        conversations.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        return res.status(200).json(conversations);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
