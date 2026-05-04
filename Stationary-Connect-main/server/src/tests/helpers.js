import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { JWT_SECRET } from '../config/index.js';

// Create a user and return { user, token }
export async function createUser({ name = 'Test User', email, password = 'Password123', role = 'Buyer' } = {}) {
  const u = await User.create({ name, email: email || `${role.toLowerCase()}_${Date.now()}@test.com`, password, roles: [role] });
  const token = jwt.sign({ userId: u._id.toString(), roles: u.roles, activeRole: role }, JWT_SECRET, { expiresIn: '1h' });
  return { user: u, token };
}

// Create an admin user and return { user, token }
export async function createAdmin() {
  const u = await User.create({
    name: 'Admin',
    email: `admin_${Date.now()}@test.com`,
    password: 'AdminPass1',
    roles: ['Admin'],
  });
  const token = jwt.sign({ userId: u._id.toString(), roles: ['Admin'], activeRole: 'Admin' }, JWT_SECRET, { expiresIn: '1h' });
  return { user: u, token };
}

// Create a product belong to a seller
export async function createProduct(sellerId, overrides = {}) {
  await Category.findOneAndUpdate({ name: 'Notebooks' }, { name: 'Notebooks', isPredefined: true }, { upsert: true });
  return Product.create({
    name: 'Test Notebook',
    description: 'A test product',
    price: 50,
    category: 'Notebooks',
    availability: true,
    quantity: 10,
    quantityType: 'individual',
    sellerId,
    ...overrides,
  });
}

export function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}
