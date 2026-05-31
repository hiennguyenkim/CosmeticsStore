const Feedback = require('../models/Feedback');

// Gửi phản hồi (Bất kỳ ai cũng có thể gửi phản hồi)
exports.createFeedback = async (req, res) => {
    try {
        const { name, email, content, rating, productId } = req.body;

        if (!name || !email || !content) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đầy đủ tên, email và nội dung ý kiến' });
        }

        const feedback = await Feedback.create({
            name,
            email,
            content,
            rating: Number(rating) || 5,
            productId: productId || null
        });

        res.status(201).json({
            success: true,
            message: 'Ý kiến phản hồi của bạn đã được gửi đi thành công! Xin cảm ơn.',
            feedback
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy danh sách phản hồi (Khách xem phản hồi đã duyệt, Staff/Admin xem hết)
exports.getFeedbacks = async (req, res) => {
    try {
        let query = {};
        
        // Nếu không có user đăng nhập hoặc đăng nhập là user thường, chỉ hiển thị phản hồi đã duyệt/trả lời
        // Đối với nhân viên/admin, hiển thị tất cả
        const isStaffOrAdmin = req.user && (req.user.role === 'staff' || req.user.role === 'admin');
        if (!isStaffOrAdmin) {
            query.status = { $in: ['approved', 'replied'] };
        }

        const feedbacks = await Feedback.find(query).populate('productId', 'name image').sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: feedbacks.length,
            feedbacks
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Trả lời phản hồi từ nhân viên (Staff / Admin)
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

        res.status(200).json({
            success: true,
            message: 'Đã gửi phản hồi trả lời thành công!',
            feedback
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
