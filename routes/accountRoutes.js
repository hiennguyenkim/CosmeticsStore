const express = require('express');
const router = express.Router();
const {
  getAccounts,
  getAccountById,
  updateAccountRole,
  updateAccountStatus,
  deleteAccount,
} = require('../controllers/accountController');
const { requireAuth, requireAdmin } = require('../middlewares/roleMiddleware');

// All account routes require Admin privileges
router.use(requireAuth, requireAdmin);

router.get('/', getAccounts);
router.get('/:id', getAccountById);
router.put('/:id/role', updateAccountRole);
router.put('/:id/status', updateAccountStatus);
router.delete('/:id', deleteAccount);

module.exports = router;
