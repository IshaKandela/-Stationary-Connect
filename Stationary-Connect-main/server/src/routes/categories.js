import { Router } from 'express';
import { Category, PREDEFINED_CATEGORIES } from '../models/Category.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const custom = await Category.find({ isPredefined: false }).distinct('name');
    const all = [...new Set([...PREDEFINED_CATEGORIES, ...custom])].sort();
    res.json(all);
  } catch (err) {
    next(err);
  }
});

export default router;
