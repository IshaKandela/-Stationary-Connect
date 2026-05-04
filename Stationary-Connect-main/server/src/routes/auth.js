import { Router } from 'express';
import {
  register,
  login,
  switchRole,
  registerValidation,
  loginValidation,
  validate,
  me,
  addRole,
} from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

router.post('/register', registerValidation, validate, register);
router.post('/login', loginValidation, validate, login);
router.post('/logout', (req, res) => res.json({ message: 'Logged out' })); // client removes token
router.post('/switch-role', authMiddleware, requireRole('Buyer', 'Seller'), (req, res, next) => {
  switchRole(req, res);
});
router.get('/me', authMiddleware, me);
router.patch('/me/roles', authMiddleware, (req, res, next) => {
  addRole(req, res).catch(next);
});

export default router;
