import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';

export async function listUsers(req, res, next) {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 }).lean();
    res.json(users);
  } catch (err) {
    next(err);
  }
}

export async function blockUser(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: true },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

export async function unblockUser(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: false },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
}

export async function listProductsAdmin(req, res, next) {
  try {
    const products = await Product.find({})
      .populate('sellerId', 'name email')
      .sort({ createdAt: -1 })
      .lean();
    res.json(products);
  } catch (err) {
    next(err);
  }
}

export async function updateProductAdmin(req, res, next) {
  try {
    const allowed = ['name', 'description', 'price', 'category', 'availability'];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }
    const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true }).populate(
      'sellerId',
      'name email'
    );
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    next(err);
  }
}

export async function deleteProductAdmin(req, res, next) {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ message: 'Product not found' });
    await Product.findByIdAndDelete(req.params.id);
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${product.sellerId}`).emit('productDeleted', {
        productId: product._id,
        productName: product.name,
      });
    }
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
}

export async function listTransactions(req, res, next) {
  try {
    const orders = await Order.find({})
      .populate('productId', 'name price')
      .populate('buyerId', 'name email')
      .populate('sellerId', 'name email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json(orders);
  } catch (err) {
    next(err);
  }
}

export async function getStats(req, res, next) {
  try {
    const [userCount, productCount, orderCount, completedOrders, ordersByStatus] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ status: 'Completed' }),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);
    const orders = await Order.find({ status: 'Completed' }).select('agreedPrice').lean();
    const totalRevenue = orders.reduce((sum, o) => sum + (o.agreedPrice || 0), 0);
    const statusBreakdown = ordersByStatus.reduce((acc, s) => {
      acc[s._id] = s.count;
      return acc;
    }, {});
    res.json({
      userCount,
      productCount,
      orderCount,
      completedOrders,
      totalRevenue,
      statusBreakdown,
    });
  } catch (err) {
    next(err);
  }
}
