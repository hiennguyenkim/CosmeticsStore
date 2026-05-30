const Feedback = require('../models/Feedback');
const Order = require('../models/Order');
const Product = require('../models/Product');

// Helper function to recalculate product rating
const recalculateProductRating = async (productId) => {
  const feedbacks = await Feedback.find({ productId, status: 'approved' });
  const avg = feedbacks.length
    ? feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length
    : 0;
  await Product.findByIdAndUpdate(productId, {
    stars: Math.round(avg * 10) / 10,
    reviewCount: feedbacks.length,
  });
};

// Get all feedbacks (staff/admin)
const getAllFeedbacks = async (req, res, next) => {
  try {
    const feedbacks = await Feedback.find()
      .sort({ createdAt: -1 })
      .populate('userId', 'name email')
      .populate('productId', 'name slug images');
    res.json(feedbacks);
  } catch (error) {
    next(error);
  }
};

// Get approved feedbacks for a product (public)
const getProductFeedbacks = async (req, res, next) => {
  try {
    const feedbacks = await Feedback.find({ productId: req.params.id, status: 'approved' })
      .sort({ createdAt: -1 })
      .populate('userId', 'name');
    res.json(feedbacks);
  } catch (error) {
    next(error);
  }
};

// Get current user's feedbacks
const getMyFeedbacks = async (req, res, next) => {
  try {
    const feedbacks = await Feedback.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('productId', 'name slug images');
    res.json(feedbacks);
  } catch (error) {
    next(error);
  }
};

// Submit feedback (requireAuth + must have purchased product)
const createFeedback = async (req, res, next) => {
  try {
    const { productId, rating, content, images } = req.body;

    if (!productId || !rating || !content) {
      return res.status(400).json({ message: 'productId, rating, and content are required' });
    }

    // Verify completed order containing this product
    const order = await Order.findOne({
      userId: req.user._id,
      status: 'completed',
      'items.productId': productId,
    });

    if (!order) {
      return res.status(400).json({
        message: 'Bạn chỉ có thể đánh giá sản phẩm này sau khi đã mua và nhận hàng thành công.',
      });
    }

    const feedback = await Feedback.create({
      userId: req.user._id,
      productId,
      orderId: order._id,
      name: req.user.name,
      email: req.user.email,
      content,
      rating: Number(rating),
      images: images || [],
      status: 'pending', // Pending by default
    });

    res.status(201).json({
      message: 'Đánh giá đã được gửi và đang chờ nhân viên kiểm duyệt!',
      feedback,
    });
  } catch (error) {
    next(error);
  }
};

// Reply to feedback (staff/admin)
const replyFeedback = async (req, res, next) => {
  try {
    const { reply } = req.body;
    const feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    feedback.reply = reply;
    feedback.repliedBy = req.user._id;
    feedback.repliedAt = new Date();
    await feedback.save();

    res.json({
      message: 'Trả lời phản hồi thành công!',
      feedback,
    });
  } catch (error) {
    next(error);
  }
};

// Update feedback status (staff/admin)
const updateFeedbackStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['pending', 'approved', 'hidden'].includes(status)) {
      return res.status(400).json({ message: 'Trạng thái phản hồi không hợp lệ' });
    }

    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    feedback.status = status;
    await feedback.save();

    // Recalculate stars and count
    await recalculateProductRating(feedback.productId);

    res.json({
      message: `Cập nhật trạng thái phản hồi sang ${status} thành công!`,
      feedback,
    });
  } catch (error) {
    next(error);
  }
};

// Delete feedback [admin]
const deleteFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(req.params.id);
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    // Recalculate stars and count
    await recalculateProductRating(feedback.productId);

    res.json({ message: 'Xóa phản hồi thành công!' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllFeedbacks,
  getProductFeedbacks,
  getMyFeedbacks,
  createFeedback,
  replyFeedback,
  updateFeedbackStatus,
  deleteFeedback,
};
