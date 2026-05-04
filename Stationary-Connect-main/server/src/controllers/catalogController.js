import { Product } from '../models/Product.js';

export async function listProducts(req, res, next) {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      sort = 'latest',
      page = 1,
      limit = 20,
    } = req.query;
    const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(50, Math.max(1, parseInt(limit, 10)));
    const query = { availability: true };

    if (search && search.trim()) {
      query.$or = [
        { name: new RegExp(search.trim(), 'i') },
        { description: new RegExp(search.trim(), 'i') },
      ];
    }
    if (category && category.trim()) query.category = category.trim();
    const priceFilter = {};
    if (minPrice != null && !isNaN(Number(minPrice))) priceFilter.$gte = Number(minPrice);
    if (maxPrice != null && !isNaN(Number(maxPrice))) priceFilter.$lte = Number(maxPrice);
    if (Object.keys(priceFilter).length) query.price = priceFilter;

    const sortOption =
      sort === 'price' ? { price: 1 } :
      sort === 'price-desc' ? { price: -1 } :
      { createdAt: -1 };
    const [products, total] = await Promise.all([
      Product.find(query).sort(sortOption).skip(skip).limit(Number(limit)).populate('sellerId', 'name email').lean(),
      Product.countDocuments(query),
    ]);

    res.json({ products, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
}

export async function getProductById(req, res, next) {
  try {
    const product = await Product.findById(req.params.id).populate('sellerId', 'name email').lean();
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    next(err);
  }
}
