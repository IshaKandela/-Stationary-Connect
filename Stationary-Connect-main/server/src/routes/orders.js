import { Router } from 'express';
import {
  createOrder,
  getMyOrders,
  updateOrderStatus,
  getOrderUnreadCount,
  markOrdersRead,
  createOrderValidation,
  updateOrderValidation,
  validate,
} from '../controllers/orderController.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

router.use(authMiddleware);

router.get('/unread-count', requireRole('Buyer', 'Seller'), getOrderUnreadCount);
router.post('/mark-read', requireRole('Buyer', 'Seller'), markOrdersRead);
router.get('/', requireRole('Buyer', 'Seller'), getMyOrders);
router.post('/', requireRole('Buyer'), createOrderValidation, validate, createOrder);
router.patch('/:id', requireRole('Seller', 'Buyer'), updateOrderValidation, validate, updateOrderStatus);

export default router;
