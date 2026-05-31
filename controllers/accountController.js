const User = require('../models/User');

// Get all accounts [admin]
const getAccounts = async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const query = {};

    if (role) {
      query.role = role;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const accounts = await User.find(query).sort({ createdAt: -1 }).select('-password');
    res.json(accounts);
  } catch (error) {
    next(error);
  }
};

// Get single account details [admin]
const getAccountById = async (req, res, next) => {
  try {
    const account = await User.findById(req.params.id).select('-password');
    if (!account) {
      return res.status(404).json({ message: 'Tài khoản không tìm thấy.' });
    }
    res.json(account);
  } catch (error) {
    next(error);
  }
};

// Update user role [admin]
const updateAccountRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['user', 'staff', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Quyền hạn không hợp lệ' });
    }

    const account = await User.findById(req.params.id);
    if (!account) {
      return res.status(404).json({ message: 'Tài khoản không tìm thấy' });
    }

    if (account._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Bạn không thể tự hạ quyền của chính mình' });
    }

    account.role = role;
    await account.save();

    res.json({
      message: `Cập nhật vai trò người dùng thành: ${role}`,
      account: {
        id: account._id,
        name: account.name,
        email: account.email,
        role: account.role,
        status: account.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Block/Unblock user [admin]
const updateAccountStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'blocked'].includes(status)) {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
    }

    const account = await User.findById(req.params.id);
    if (!account) {
      return res.status(404).json({ message: 'Tài khoản không tìm thấy' });
    }

    if (account._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Bạn không thể tự khóa tài khoản của chính mình' });
    }

    account.status = status;
    await account.save();

    res.json({
      message: `Cập nhật trạng thái người dùng thành: ${status}`,
      account: {
        id: account._id,
        name: account.name,
        email: account.email,
        role: account.role,
        status: account.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Delete account [admin]
const deleteAccount = async (req, res, next) => {
  try {
    const account = await User.findById(req.params.id);
    if (!account) {
      return res.status(404).json({ message: 'Tài khoản không tìm thấy' });
    }

    if (account._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Bạn không thể tự xóa tài khoản của chính mình' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'Xóa tài khoản thành công!' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAccounts,
  getAccountById,
  updateAccountRole,
  updateAccountStatus,
  deleteAccount,
};
