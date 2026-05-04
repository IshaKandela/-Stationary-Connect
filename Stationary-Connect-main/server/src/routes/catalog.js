import { Router } from 'express';
import { param } from 'express-validator';
import { listProducts, getProductById } from '../controllers/catalogController.js';

const router = Router();

router.get('/', listProducts);
router.get('/:id', param('id').isMongoId(), (req, res, next) => {
  getProductById(req, res).catch(next);
});

export default router;
