import { body, param, validationResult } from 'express-validator';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { ORDER_STATUSES } from '../models/Order.js';

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
}

export const createOrderValidation = [
  body('productId').isMongoId(),
  body('agreedPrice').isFloat({ min: 0 }),
  body('quantity').isInt({ min: 1 }),
];

export async function createOrder(req, res, next) {
  try {
    const { productId, agreedPrice, quantity } = req.body;
    const product = await Product.findById(productId).lean();
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (!product.availability) return res.status(400).json({ message: 'Product not available' });
    if (product.sellerId.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot order your own product' });
    }
    const qty = Number(quantity);
    if (qty < 1 || qty > product.quantity) {
      return res.status(400).json({ message: `Quantity must be between 1 and ${product.quantity}` });
    }
    const price = Number(agreedPrice);
    if (price > product.price) {
      return res.status(400).json({ message: `Agreed price cannot exceed listed price (₹${product.price})` });
    }
    const order = await Order.create({
      buyerId: req.user._id,
      sellerId: product.sellerId,
      productId,
      agreedPrice: price,
      quantity: qty,
      status: 'Pending',
    });
    const populated = await Order.findById(order._id)
      .populate('productId', 'name price')
      .populate('sellerId', 'name email')
      .populate('buyerId', 'name email')
      .lean();
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${product.sellerId}`).emit('newOrder', populated);
    }
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const isSeller = req.activeRole === 'Seller';
    const filter = isSeller ? { sellerId: req.user._id } : { buyerId: req.user._id };
    const orders = await Order.find(filter)
      .populate('productId', 'name price category quantityType packSize')
      .populate(isSeller ? 'buyerId' : 'sellerId', 'name email')
      .sort({ createdAt: -1 })
      .lean();
    res.json(orders);
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['Confirmed', 'Rejected', 'Completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    const isSeller = req.activeRole === 'Seller';
    if (isSeller && order.sellerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not your order' });
    }
    if (status === 'Completed' && order.sellerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only seller can mark completed' });
    }
    if (status === 'Confirmed' || status === 'Rejected') {
      if (order.sellerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Only seller can confirm or reject' });
      }
      if (order.status !== 'Pending') {
        return res.status(400).json({ message: 'Order already processed' });
      }
    }
    if (status === 'Completed' && order.status !== 'Confirmed') {
      return res.status(400).json({ message: 'Order must be confirmed first' });
    }
    order.status = status;
    await order.save();
    const populated = await Order.findById(order._id)
      .populate('productId', 'name price')
      .populate('sellerId', 'name email')
      .populate('buyerId', 'name email')
      .lean();
    const socketIo = req.app.get('io');
    if (socketIo) {
      // Notify buyer of status change
      socketIo.to(`user:${populated.buyerId._id}`).emit('orderStatusChanged', populated);
    }
    res.json(populated);
  } catch (err) {
    next(err);
  }
}

export const updateOrderValidation = [
  param('id').isMongoId(),
  body('status').isIn(ORDER_STATUSES),
];

export async function getOrderUnreadCount(req, res, next) {
  try {
    const userId = req.user._id;
    const activeRole = req.activeRole;
    const userDoc = await User.findById(userId).select('ordersLastReadAt').lean();
    const lastRead = userDoc?.ordersLastReadAt ?? null;

    let count = 0;
    if (activeRole === 'Seller') {
      // Seller sees badge for new Pending orders
      const query = { sellerId: userId, status: 'Pending' };
      if (lastRead) query.createdAt = { $gt: lastRead };
      count = await Order.countDocuments(query);
    } else {
      // Buyer sees badge for orders whose status changed to Confirmed/Rejected/Completed
      const query = { buyerId: userId, status: { $in: ['Confirmed', 'Rejected', 'Completed'] } };
      if (lastRead) query.updatedAt = { $gt: lastRead };
      count = await Order.countDocuments(query);
    }
    res.json({ count });
  } catch (err) {
    next(err);
  }
}

export async function markOrdersRead(req, res, next) {
  try {
    await User.findByIdAndUpdate(req.user._id, { ordersLastReadAt: new Date() });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
