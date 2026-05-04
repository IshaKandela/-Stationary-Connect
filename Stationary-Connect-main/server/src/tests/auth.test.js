/**
 * FR1–FR6: User Authentication & Roles
 *
 * FR1  – register as Buyer or Seller
 * FR2  – secure login with JWT
 * FR3  – passwords encrypted with bcrypt
 * FR4  – role-based access control
 * FR5  – separate dashboards (route protection)
 * FR6  – secure logout (token rejection)
 */
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../server.js';
import { User } from '../models/User.js';
import { createUser, createAdmin, authHeader } from './helpers.js';

describe('FR1 – Users can register as Buyer or Seller', () => {
  test('registers a Buyer and returns a JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@test.com',
      password: 'Password1',
      role: 'Buyer',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.roles).toContain('Buyer');
    expect(res.body.user.activeRole).toBe('Buyer');
  });

  test('registers a Seller and returns a JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@test.com',
      password: 'Password1',
      role: 'Seller',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.roles).toContain('Seller');
  });

  test('rejects registration with an Admin role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Evil',
      email: 'evil@test.com',
      password: 'Password1',
      role: 'Admin',
    });
    expect(res.status).toBe(400);
  });

  test('rejects duplicate email', async () => {
    await request(app).post('/api/auth/register').send({ name: 'A', email: 'dup@test.com', password: 'Password1', role: 'Buyer' });
    const res = await request(app).post('/api/auth/register').send({ name: 'B', email: 'dup@test.com', password: 'Password1', role: 'Seller' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already registered/i);
  });

  test('rejects missing required fields', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'x@test.com' });
    expect(res.status).toBe(400);
  });
});

describe('FR2 – Secure login using JWT authentication', () => {
  test('returns a JWT token on valid credentials', async () => {
    await request(app).post('/api/auth/register').send({ name: 'C', email: 'c@test.com', password: 'Password1', role: 'Buyer' });
    const res = await request(app).post('/api/auth/login').send({ email: 'c@test.com', password: 'Password1' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(typeof res.body.token).toBe('string');
    expect(res.body.token.split('.')).toHaveLength(3); // valid JWT structure
  });

  test('rejects wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send({ name: 'D', email: 'd@test.com', password: 'Password1', role: 'Buyer' });
    const res = await request(app).post('/api/auth/login').send({ email: 'd@test.com', password: 'WrongPass' });
    expect(res.status).toBe(401);
  });

  test('rejects non-existent email with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@test.com', password: 'Password1' });
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me returns user when token is valid', async () => {
    const { token } = await createUser({ role: 'Buyer' });
    const res = await request(app).get('/api/auth/me').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.user).toBeTruthy();
  });

  test('GET /api/auth/me returns 401 without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

describe('FR3 – Passwords encrypted with bcrypt', () => {
  test('stored password is a bcrypt hash, not plain text', async () => {
    await request(app).post('/api/auth/register').send({ name: 'E', email: 'e@test.com', password: 'Password1', role: 'Buyer' });
    const user = await User.findOne({ email: 'e@test.com' }).select('+password');
    expect(user.password).not.toBe('Password1');
    expect(user.password.startsWith('$2')).toBe(true); // bcrypt hash prefix
  });

  test('bcrypt.compare validates the correct password against the stored hash', async () => {
    await request(app).post('/api/auth/register').send({ name: 'F', email: 'f@test.com', password: 'MySecret9', role: 'Buyer' });
    const user = await User.findOne({ email: 'f@test.com' }).select('+password');
    const valid = await bcrypt.compare('MySecret9', user.password);
    expect(valid).toBe(true);
  });

  test('wrong password fails bcrypt.compare', async () => {
    await request(app).post('/api/auth/register').send({ name: 'G', email: 'g@test.com', password: 'MySecret9', role: 'Buyer' });
    const user = await User.findOne({ email: 'g@test.com' }).select('+password');
    const valid = await bcrypt.compare('WrongPassword', user.password);
    expect(valid).toBe(false);
  });
});

describe('FR4 – Role-based access control', () => {
  test('Buyer cannot access seller product creation', async () => {
    const { token } = await createUser({ role: 'Buyer' });
    const res = await request(app)
      .post('/api/products')
      .set(authHeader(token))
      .send({ name: 'Pen', price: 5, category: 'Pens', quantity: 1 });
    expect(res.status).toBe(403);
  });

  test('Seller cannot access admin routes', async () => {
    const { token } = await createUser({ role: 'Seller' });
    const res = await request(app).get('/api/admin/users').set(authHeader(token));
    expect(res.status).toBe(403);
  });

  test('Buyer cannot access admin routes', async () => {
    const { token } = await createUser({ role: 'Buyer' });
    const res = await request(app).get('/api/admin/users').set(authHeader(token));
    expect(res.status).toBe(403);
  });

  test('Admin can access admin routes', async () => {
    const { token } = await createAdmin();
    const res = await request(app).get('/api/admin/users').set(authHeader(token));
    expect(res.status).toBe(200);
  });

  test('Unauthenticated request to protected route returns 401', async () => {
    const res = await request(app).get('/api/products');
    // products route is seller-only; no token → 401
    expect([401, 403]).toContain(res.status);
  });
});

describe('FR5 – Separate dashboards (route protection)', () => {
  test('Seller can access /api/products (seller dashboard data)', async () => {
    const { token } = await createUser({ role: 'Seller' });
    const res = await request(app).get('/api/products').set(authHeader(token));
    expect(res.status).toBe(200);
  });

  test('Buyer can access /api/catalog (browse products)', async () => {
    const { token } = await createUser({ role: 'Buyer' });
    const res = await request(app).get('/api/catalog');
    expect(res.status).toBe(200);
  });

  test('Admin dashboard route /api/admin/users requires Admin role', async () => {
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    const { token: adminToken } = await createAdmin();
    const forbidden = await request(app).get('/api/admin/users').set(authHeader(buyerToken));
    const allowed = await request(app).get('/api/admin/users').set(authHeader(adminToken));
    expect(forbidden.status).toBe(403);
    expect(allowed.status).toBe(200);
  });
});

describe('FR6 – Secure logout (token invalidation at client)', () => {
  test('an invalid / tampered token is rejected with 401', async () => {
    const res = await request(app).get('/api/auth/me').set({ Authorization: 'Bearer invalidtoken.abc.xyz' });
    expect(res.status).toBe(401);
  });

  test('a blocked user cannot authenticate even with a valid token', async () => {
    const { user, token } = await createUser({ role: 'Buyer' });
    await User.findByIdAndUpdate(user._id, { isBlocked: true });
    const res = await request(app).get('/api/auth/me').set(authHeader(token));
    expect(res.status).toBe(403);
  });
});
