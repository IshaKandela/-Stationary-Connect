import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import {
  getOrCreateConversation,
  getConversations,
  getMessages,
  sendMessage,
  getUnreadCount,
  markAsRead,
} from '../controllers/chatController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/conversations', getConversations);
router.get('/unread-count', getUnreadCount);
router.get(
  '/conversation/product/:productId',
  param('productId').isMongoId(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  },
  getOrCreateConversation
);
router.get(
  '/conversation/:conversationId/messages',
  param('conversationId').isMongoId(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  },
  getMessages
);
router.post(
  '/conversation/:conversationId/read',
  param('conversationId').isMongoId(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  },
  markAsRead
);
router.post(
  '/conversation/:conversationId/messages',
  param('conversationId').isMongoId(),
  body('text').trim().notEmpty(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  },
  sendMessage
);

export default router;
