import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { Product } from '../models/Product.js';

export async function getOrCreateConversation(req, res, next) {
  try {
    const { productId } = req.params;
    const product = await Product.findById(productId).lean();
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const productSellerId = product.sellerId;
    const userId = req.user._id;
    let conv = await Conversation.findOne({
      productId,
      $or: [{ buyerId: userId }, { sellerId: userId }],
    })
      .populate('productId', 'name price')
      .populate('buyerId', 'name')
      .populate('sellerId', 'name')
      .lean();
    if (!conv) {
      if (productSellerId.toString() === userId.toString()) {
        return res.status(404).json({ message: 'No conversation yet. Buyers start conversations from the product page.' });
      }
      const created = await Conversation.create({
        productId,
        buyerId: userId,
        sellerId: productSellerId,
      });
      conv = await Conversation.findById(created._id)
        .populate('productId', 'name price')
        .populate('buyerId', 'name')
        .populate('sellerId', 'name')
        .lean();
    }
    res.json(conv);
  } catch (err) {
    next(err);
  }
}

export async function getUnreadCount(req, res, next) {
  try {
    const userId = req.user._id;
    const userIdStr = String(userId);
    const conversations = await Conversation.find({
      $or: [{ buyerId: userId }, { sellerId: userId }],
    }).lean();
    if (conversations.length === 0) return res.json({ count: 0 });
    let count = 0;
    for (const conv of conversations) {
      const lastRead = conv.lastReadAt?.[userIdStr] ?? null;
      const query = { conversationId: conv._id, senderId: { $ne: userId } };
      if (lastRead) query.createdAt = { $gt: lastRead };
      const unread = await Message.countDocuments(query);
      if (unread > 0) count += 1;
    }
    res.json({ count });
  } catch (err) {
    next(err);
  }
}

export async function markAsRead(req, res, next) {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;
    const conv = await Conversation.findById(conversationId);
    if (!conv) return res.status(404).json({ message: 'Conversation not found' });
    if (conv.buyerId.toString() !== userId.toString() && conv.sellerId.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Not part of this conversation' });
    }
    conv.lastReadAt.set(userId.toString(), new Date());
    await conv.save();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function getConversations(req, res, next) {
  try {
    const userId = req.user._id;
    const conversations = await Conversation.find({
      $or: [{ buyerId: userId }, { sellerId: userId }],
    })
      .populate('productId', 'name price')
      .populate('buyerId', 'name')
      .populate('sellerId', 'name')
      .sort({ updatedAt: -1 })
      .lean();
    res.json(conversations);
  } catch (err) {
    next(err);
  }
}

export async function getMessages(req, res, next) {
  try {
    const { conversationId } = req.params;
    const conv = await Conversation.findById(conversationId).lean();
    if (!conv) return res.status(404).json({ message: 'Conversation not found' });
    const userId = req.user._id.toString();
    if (conv.buyerId.toString() !== userId && conv.sellerId.toString() !== userId) {
      return res.status(403).json({ message: 'Not part of this conversation' });
    }
    const messages = await Message.find({ conversationId })
      .populate('senderId', 'name')
      .sort({ createdAt: 1 })
      .lean();
    res.json(messages);
  } catch (err) {
    next(err);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const { conversationId } = req.params;
    const { text } = req.body;
    const conv = await Conversation.findById(conversationId);
    if (!conv) return res.status(404).json({ message: 'Conversation not found' });
    const userId = req.user._id.toString();
    if (conv.buyerId.toString() !== userId && conv.sellerId.toString() !== userId) {
      return res.status(403).json({ message: 'Not part of this conversation' });
    }
    const msg = await Message.create({
      conversationId,
      senderId: req.user._id,
      text: (text || '').trim(),
    });
    const populated = await Message.findById(msg._id).populate('senderId', 'name').lean();
    const io = req.app.get('io');
    if (io) {
      io.to(`conv:${conversationId}`).emit('newMessage', populated);
    }
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}
