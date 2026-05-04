import { Router } from 'express';
import { param } from 'express-validator';
import {
  createProduct,
  getMyProducts,
  updateProduct,
  deleteProduct,
  createProductValidation,
  updateProductValidation,
  validate,
} from '../controllers/productController.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

router.use(authMiddleware);
router.use(requireRole('Seller'));

router.get('/', getMyProducts);
router.post('/', createProductValidation, validate, createProduct);
router.put('/:id', updateProductValidation, validate, updateProduct);
router.delete('/:id', param('id').isMongoId(), validate, deleteProduct);

export default router;
