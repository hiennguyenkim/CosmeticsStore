const Feedback = require('../models/Feedback');

exports.createFeedback = async (req, res) => {
    try {
        const { name, email, content, rating, productId } = req.body;
        const authorName = name || (req.user && req.user.name);
        const authorEmail = email || (req.user && req.user.email);

        if (!authorName || !authorEmail || !content) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đầy đủ tên, email và nội dung ý kiến' });
        }

        const feedback = await Feedback.create({
            userId: req.user ? req.user._id : null,
            name: authorName,
            email: authorEmail,
            content,
            rating: Number(rating) || 5,
            productId: productId || null
        });

        return res.status(201).json({
            success: true,
            message: 'Ý kiến phản hồi của bạn đã được gửi đi thành công! Xin cảm ơn.',
            feedback
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getFeedbacks = async (req, res) => {
    try {
        const query = {};
        const isStaffOrAdmin = req.user && (req.user.role === 'staff' || req.user.role === 'admin');

        if (!isStaffOrAdmin) {
            query.status = { $in: ['approved', 'replied'] };
        }

        const feedbacks = await Feedback.find(query).populate('productId', 'name image').sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: feedbacks.length,
            feedbacks
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getFeedbacksByProduct = async (req, res) => {
    try {
        const feedbacks = await Feedback.find({
            productId: req.params.productId,
            status: { $in: ['approved', 'replied'] }
        }).sort({ createdAt: -1 });

        return res.status(200).json(feedbacks);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getMyFeedbacks = async (req, res) => {
    try {
        const feedbacks = await Feedback.find({ userId: req.user._id })
            .populate('productId', 'name image')
            .sort({ createdAt: -1 });

        return res.status(200).json(feedbacks);
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateFeedbackStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['pending', 'approved', 'replied', 'hidden'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: 'Trạng thái phản hồi không hợp lệ' });
        }

        const feedback = await Feedback.findById(req.params.id);
        if (!feedback) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy phản hồi này' });
        }

        feedback.status = status;
        await feedback.save();

        return res.status(200).json({
            success: true,
            message: 'Đã cập nhật trạng thái phản hồi thành công',
            feedback
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.replyFeedback = async (req, res) => {
    try {
        const { reply } = req.body;

        if (!reply) {
            return res.status(400).json({ success: false, message: 'Vui lòng điền nội dung trả lời phản hồi' });
        }

        const feedback = await Feedback.findById(req.params.id);
        if (!feedback) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy phản hồi này' });
        }

        feedback.reply = reply;
        feedback.status = 'replied';
        await feedback.save();

        return res.status(200).json({
            success: true,
            message: 'Đã gửi phản hồi trả lời thành công!',
            feedback
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
