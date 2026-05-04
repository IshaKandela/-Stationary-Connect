import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import { User, ROLES } from '../models/User.js';
import { JWT_SECRET } from '../config/index.js';

function jwtSign(user, activeRole) {
  return jwt.sign(
    { userId: user._id.toString(), roles: user.roles, activeRole: activeRole || user.roles[0] },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(ROLES.filter((r) => r !== 'Admin')).withMessage('Role must be Buyer or Seller'),
];

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
}

export async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    const user = await User.create({
      name,
      email,
      password,
      roles: [role],
    });
    const token = jwtSign(user, role);
    res.status(201).json({
      user: { id: user._id, name: user.name, email: user.email, roles: user.roles, activeRole: role },
      token,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (user.isBlocked) {
      return res.status(403).json({ message: 'Account is blocked' });
    }
    const match = await user.comparePassword(password);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const activeRole = user.roles[0];
    const token = jwtSign(user, activeRole);
    res.json({
      user: { id: user._id, name: user.name, email: user.email, roles: user.roles, activeRole },
      token,
    });
  } catch (err) {
    next(err);
  }
}

export const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
];

export function switchRole(req, res) {
  const { activeRole } = req.body;
  const allowed = req.user.roles;
  if (!activeRole || !allowed.includes(activeRole)) {
    return res.status(400).json({ message: 'Invalid role. Choose from: ' + allowed.join(', ') });
  }
  const token = jwtSign(req.user, activeRole);
  res.json({ activeRole, token });
}

export function me(req, res) {
  res.json({
    user: req.user,
    activeRole: req.activeRole,
  });
}

export async function addRole(req, res, next) {
  try {
    const { role } = req.body;
    const allowed = ['Buyer', 'Seller'];
    if (!allowed.includes(role)) {
      return res.status(400).json({ message: 'Role must be Buyer or Seller' });
    }
    const user = await User.findById(req.user._id);
    if (user.roles.includes(role)) {
      return res.status(400).json({ message: 'You already have this role' });
    }
    user.roles.push(role);
    await user.save();
    const updated = await User.findById(user._id).select('-password').lean();
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
}
