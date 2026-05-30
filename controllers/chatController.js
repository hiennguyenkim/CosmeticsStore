const Message = require('../models/Message');
const User = require('../models/User');

// Send message
const sendMessage = async (req, res, next) => {
  try {
    const { receiverId, content } = req.body;

    if (!receiverId || !content) {
      return res.status(400).json({ message: 'receiverId and content are required' });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver not found' });
    }

    const message = await Message.create({
      senderId: req.user._id,
      receiverId,
      content,
      isRead: false,
    });

    res.status(201).json(message);
  } catch (error) {
    next(error);
  }
};

// Get conversations list (staff/admin)
const getConversations = async (req, res, next) => {
  try {
    // Find all distinct users who have sent or received messages
    const senders = await Message.distinct('senderId');
    const receivers = await Message.distinct('receiverId');
    
    const allUserIds = [...new Set([...senders.map(s => s.toString()), ...receivers.map(r => r.toString())])];
    
    // We only care about conversations with customers (role: 'user')
    const customers = await User.find({
      _id: { $in: allUserIds },
      role: 'user',
    }).select('name email phone');

    const conversations = [];

    for (const customer of customers) {
      // Find the last message between this customer and any staff/admin
      const lastMsg = await Message.findOne({
        $or: [
          { senderId: customer._id },
          { receiverId: customer._id }
        ]
      }).sort({ createdAt: -1 });

      if (lastMsg) {
        // Count unread messages sent by this customer
        const unreadCount = await Message.countDocuments({
          senderId: customer._id,
          isRead: false
        });

        conversations.push({
          customer,
          lastMessage: lastMsg,
          unreadCount,
        });
      }
    }

    // Sort conversations by the latest message time
    conversations.sort((a, b) => b.lastMessage.createdAt - a.lastMessage.createdAt);

    res.json(conversations);
  } catch (error) {
    next(error);
  }
};

// Get message history with a specific user
const getMessages = async (req, res, next) => {
  try {
    const withUserId = req.query.with;

    if (!withUserId) {
      return res.status(400).json({ message: "Query parameter 'with' (userId) is required" });
    }

    const messages = await Message.find({
      $or: [
        { senderId: req.user._id, receiverId: withUserId },
        { senderId: withUserId, receiverId: req.user._id }
      ]
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    next(error);
  }
};

// Mark messages as read
const markAsRead = async (req, res, next) => {
  try {
    const { senderId } = req.body;

    if (!senderId) {
      return res.status(400).json({ message: 'senderId is required' });
    }

    await Message.updateMany(
      {
        senderId,
        receiverId: req.user._id,
        isRead: false
      },
      {
        isRead: true
      }
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    next(error);
  }
};

// Get staff list (for customers to choose who to chat with)
const getStaffList = async (req, res, next) => {
  try {
    const staff = await User.find({
      role: { $in: ['staff', 'admin'] },
      status: 'active'
    }).select('name email role');
    
    res.json(staff);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendMessage,
  getConversations,
  getMessages,
  markAsRead,
  getStaffList,
};
