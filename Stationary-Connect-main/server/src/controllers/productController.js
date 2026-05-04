import { body, param, validationResult } from 'express-validator';
import { Product } from '../models/Product.js';
import { Category, PREDEFINED_CATEGORIES } from '../models/Category.js';

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const msg = errors.array().map((e) => e.msg).filter(Boolean).join('; ') || 'Validation failed';
    return res.status(400).json({ message: msg, errors: errors.array() });
  }
  next();
}

const categoryChoices = [...PREDEFINED_CATEGORIES];

const MAX_IMAGES = 3;
const MAX_IMAGE_SIZE = 400000; // ~400KB base64

function sanitizeImages(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((url) => typeof url === 'string' && url.startsWith('data:image/') && url.length < MAX_IMAGE_SIZE)
    .slice(0, MAX_IMAGES);
}

export const createProductValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('description').optional().trim(),
  body('price').isFloat({ min: 0 }).withMessage('Valid price required'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('availability').optional().isBoolean(),
  body('quantity').optional().isInt({ min: 1 }),
  body('quantityType').optional().isIn(['individual', 'pack']),
  body('packSize').optional().isInt({ min: 1 }),
  body('images').optional().isArray(),
];

export const updateProductValidation = [
  param('id').isMongoId(),
  body('name').optional().trim().notEmpty(),
  body('description').optional().trim(),
  body('price').optional().isFloat({ min: 0 }),
  body('category').optional().trim().notEmpty(),
  body('availability').optional().isBoolean(),
  body('quantity').optional().isInt({ min: 1 }),
  body('quantityType').optional().isIn(['individual', 'pack']),
  body('packSize').optional().isInt({ min: 1 }),
  body('images').optional().isArray(),
];

export async function createProduct(req, res, next) {
  try {
    const { name, description, price, category, availability, quantity, quantityType, packSize, images } = req.body;
    const cat = category.trim();
    if (!PREDEFINED_CATEGORIES.includes(cat)) {
      await Category.findOneAndUpdate(
        { name: cat },
        { name: cat, isPredefined: false },
        { upsert: true }
      );
    }
    const qty = quantity != null ? Number(quantity) : 1;
    const qtyType = quantityType === 'pack' ? 'pack' : 'individual';
    const pack = qtyType === 'pack' && packSize != null ? Number(packSize) : undefined;
    const product = await Product.create({
      name,
      description: description || '',
      price: Number(price),
      category: cat,
      availability: availability !== false,
      quantity: qty,
      quantityType: qtyType,
      packSize: pack,
      sellerId: req.user._id,
      images: sanitizeImages(images || []),
    });
    const populated = await Product.findById(product._id).populate('sellerId', 'name email').lean();
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

export async function getMyProducts(req, res, next) {
  try {
    const products = await Product.find({ sellerId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json(products);
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const product = await Product.findOne({ _id: req.params.id, sellerId: req.user._id });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const { name, description, price, category, availability, quantity, quantityType, packSize, images } = req.body;
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = Number(price);
    if (category !== undefined) {
      product.category = category;
      if (!PREDEFINED_CATEGORIES.includes(category)) {
        await Category.findOneAndUpdate(
          { name: category },
          { name: category, isPredefined: false },
          { upsert: true }
        );
      }
    }
    if (availability !== undefined) product.availability = availability;
    if (quantity !== undefined) product.quantity = Number(quantity);
    if (quantityType !== undefined) {
      product.quantityType = quantityType === 'pack' ? 'pack' : 'individual';
      if (product.quantityType === 'individual') product.packSize = undefined;
    }
    if (packSize !== undefined) product.packSize = quantityType === 'pack' ? Number(packSize) : undefined;
    if (images !== undefined) product.images = sanitizeImages(images);
    await product.save();
    res.json(product);
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const result = await Product.findOneAndDelete({
      _id: req.params.id,
      sellerId: req.user._id,
    });
    if (!result) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
}

export function getCategories(req, res, next) {
  res.json(categoryChoices);
}
