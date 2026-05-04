import { Router } from 'express';
import { param } from 'express-validator';
import { validationResult } from 'express-validator';
import {
  listUsers,
  blockUser,
  unblockUser,
  listProductsAdmin,
  updateProductAdmin,
  deleteProductAdmin,
  listTransactions,
  getStats,
} from '../controllers/adminController.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

router.use(authMiddleware);
router.use(requireRole('Admin'));

const validateId = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

router.get('/users', listUsers);
router.patch('/users/:id/block', param('id').isMongoId(), validateId, blockUser);
router.patch('/users/:id/unblock', param('id').isMongoId(), validateId, unblockUser);

router.get('/products', listProductsAdmin);
router.patch('/products/:id', param('id').isMongoId(), validateId, updateProductAdmin);
router.delete('/products/:id', param('id').isMongoId(), validateId, deleteProductAdmin);

router.get('/transactions', listTransactions);
router.get('/stats', getStats);

export default router;
