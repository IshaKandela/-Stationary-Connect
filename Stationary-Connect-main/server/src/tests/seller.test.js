/**
 * FR17–FR25: Seller Features
 *
 * FR17 – seller can add products with images (catalog-visible)
 * FR18 – seller can edit their own products
 * FR19 – seller cannot edit another seller's products
 * FR20 – seller can delete their own products
 * FR21 – seller can view incoming orders
 * FR22 – seller can update order status (Confirmed / Rejected / Completed)
 * FR23 – seller cannot change another seller's order status
 * FR24 – seller can chat with buyers
 * FR25 – seller can view their own product listings
 */
import request from 'supertest';
import { app } from '../server.js';
import { createUser, createProduct, authHeader } from './helpers.js';

// ---------------------------------------------------------------------------
// Product management – FR17, FR18, FR19, FR20
// ---------------------------------------------------------------------------

describe('FR17 – Sellers can add products (appear in catalog)', () => {
  test('POST /api/products creates a product for a valid Seller', async () => {
    const { token } = await createUser({ role: 'Seller' });
    const res = await request(app)
      .post('/api/products')
      .set(authHeader(token))
      .send({ name: 'Red Pen', price: 10, category: 'Pens', quantity: 50 });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Red Pen');
    expect(res.body.sellerId).toBeTruthy();
  });

  test('newly added product is visible in the public catalog', async () => {
    const { user } = await createUser({ role: 'Seller' });
    const product = await createProduct(user._id, { name: 'Visible Marker' });
    const res = await request(app).get('/api/catalog');
    expect(res.body.products.some((p) => p._id.toString() === product._id.toString())).toBe(true);
  });

  test('Buyer cannot create a product (403)', async () => {
    const { token } = await createUser({ role: 'Buyer' });
    const res = await request(app)
      .post('/api/products')
      .set(authHeader(token))
      .send({ name: 'Hack Pen', price: 10, category: 'Pens', quantity: 5 });
    expect(res.status).toBe(403);
  });
});

describe('FR18 – Sellers can edit their own products', () => {
  test('PUT /api/products/:id updates name and price', async () => {
    const { user, token } = await createUser({ role: 'Seller' });
    const product = await createProduct(user._id, { name: 'Old Name', price: 5 });
    const res = await request(app)
      .put(`/api/products/${product._id}`)
      .set(authHeader(token))
      .send({ name: 'New Name', price: 15 });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('New Name');
    expect(res.body.price).toBe(15);
  });
});

describe('FR19 – Sellers cannot edit another seller\'s products', () => {
  test('PUT returns 404 (not found for that seller) when seller does not own the product', async () => {
    const { user: seller1 } = await createUser({ role: 'Seller' });
    const { token: token2 } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller1._id, { name: 'Seller1 Pen' });
    const res = await request(app)
      .put(`/api/products/${product._id}`)
      .set(authHeader(token2))
      .send({ name: 'Hijacked Pen' });
    expect(res.status).toBe(404); // controller uses findOne({_id, sellerId}) → 404 for non-owner
  });
});

describe('FR20 – Sellers can delete their own products', () => {
  test('DELETE /api/products/:id removes the product', async () => {
    const { user, token } = await createUser({ role: 'Seller' });
    const product = await createProduct(user._id);
    const res = await request(app).delete(`/api/products/${product._id}`).set(authHeader(token));
    expect(res.status).toBe(200);
    // Confirm it is gone from catalog
    const catalogRes = await request(app).get(`/api/catalog/${product._id}`);
    expect(catalogRes.status).toBe(404);
  });

  test('Seller cannot delete another seller\'s product', async () => {
    const { user: seller1 } = await createUser({ role: 'Seller' });
    const { token: token2 } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller1._id);
    const res = await request(app).delete(`/api/products/${product._id}`).set(authHeader(token2));
    expect(res.status).toBe(404); // controller uses findOneAndDelete({_id, sellerId}) → 404 for non-owner
  });
});

// ---------------------------------------------------------------------------
// Order management – FR21, FR22, FR23
// ---------------------------------------------------------------------------

describe('FR21 – Sellers can view incoming orders for their products', () => {
  test('GET /api/orders returns orders belonging to seller\'s products', async () => {
    const { user: seller, token: sellerToken } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 10 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    await request(app).post('/api/orders').set(authHeader(buyerToken)).send({ productId: product._id.toString(), quantity: 1, agreedPrice: product.price });
    const res = await request(app).get('/api/orders').set(authHeader(sellerToken));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    // All orders are for the seller's product
    res.body.forEach((order) => {
      const sellerId = order.sellerId?._id?.toString() ?? order.sellerId?.toString();
      expect(sellerId).toBe(seller._id.toString());
    });
  });
});

describe('FR22 – Sellers can update order status', () => {
  test('seller can confirm a pending order', async () => {
    const { user: seller, token: sellerToken } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    const orderRes = await request(app)
      .post('/api/orders')
      .set(authHeader(buyerToken))
      .send({ productId: product._id.toString(), quantity: 1, agreedPrice: product.price });
    const updateRes = await request(app)
      .patch(`/api/orders/${orderRes.body._id}`)
      .set(authHeader(sellerToken))
      .send({ status: 'Confirmed' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.status).toBe('Confirmed');
  });

  test('seller can reject an order', async () => {
    const { user: seller, token: sellerToken } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    const orderRes = await request(app)
      .post('/api/orders')
      .set(authHeader(buyerToken))
      .send({ productId: product._id.toString(), quantity: 1, agreedPrice: product.price });
    const updateRes = await request(app)
      .patch(`/api/orders/${orderRes.body._id}`)
      .set(authHeader(sellerToken))
      .send({ status: 'Rejected' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.status).toBe('Rejected');
  });

  test('seller can mark an order as Completed', async () => {
    const { user: seller, token: sellerToken } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    const orderRes = await request(app)
      .post('/api/orders')
      .set(authHeader(buyerToken))
      .send({ productId: product._id.toString(), quantity: 1, agreedPrice: product.price });
    await request(app)
      .patch(`/api/orders/${orderRes.body._id}`)
      .set(authHeader(sellerToken))
      .send({ status: 'Confirmed' });
    const completeRes = await request(app)
      .patch(`/api/orders/${orderRes.body._id}`)
      .set(authHeader(sellerToken))
      .send({ status: 'Completed' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.status).toBe('Completed');
  });
});

describe('FR23 – Sellers cannot manage another seller\'s orders', () => {
  test('PATCH /api/orders/:id returns 403 for the wrong seller', async () => {
    const { user: seller1 } = await createUser({ role: 'Seller' });
    const { token: token2 } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller1._id, { quantity: 5 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    const orderRes = await request(app)
      .post('/api/orders')
      .set(authHeader(buyerToken))
      .send({ productId: product._id.toString(), quantity: 1, agreedPrice: product.price });
    // seller2 tries to update seller1's order
    const res = await request(app)
      .patch(`/api/orders/${orderRes.body._id}`)
      .set(authHeader(token2))
      .send({ status: 'Confirmed' });
    expect(res.status).toBe(403);
  });
});

// ---------------------------------------------------------------------------
// Seller chat – FR24
// ---------------------------------------------------------------------------

describe('FR24 – Sellers can chat with buyers', () => {
  test('Seller can send a message inside a conversation', async () => {
    const { user: buyer, token: buyerToken } = await createUser({ role: 'Buyer' });
    const { user: seller, token: sellerToken } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    // buyer opens conversation from the product page
    const convRes = await request(app)
      .get(`/api/chat/conversation/product/${product._id}`)
      .set(authHeader(buyerToken));
    expect(convRes.status).toBe(200);
    const convId = convRes.body._id;
    // seller replies
    const msgRes = await request(app)
      .post(`/api/chat/conversation/${convId}/messages`)
      .set(authHeader(sellerToken))
      .send({ text: 'Hi buyer!' });
    expect(msgRes.status).toBe(201);
    expect(msgRes.body.text).toBe('Hi buyer!');
    expect(msgRes.body.senderId._id.toString()).toBe(seller._id.toString());
  });

  test('Seller can list their conversations', async () => {
    const { user: buyer, token: buyerToken } = await createUser({ role: 'Buyer' });
    const { user: seller, token: sellerToken } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    await request(app)
      .get(`/api/chat/conversation/product/${product._id}`)
      .set(authHeader(buyerToken));
    const res = await request(app).get('/api/chat/conversations').set(authHeader(sellerToken));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });
});

// ---------------------------------------------------------------------------
// Seller product listings – FR25
// ---------------------------------------------------------------------------

describe('FR25 – Sellers see only their own listings', () => {
  test('GET /api/products returns only the authenticated seller\'s products', async () => {
    const { user: seller1, token: token1 } = await createUser({ role: 'Seller' });
    const { user: seller2 } = await createUser({ role: 'Seller' });
    await createProduct(seller1._id, { name: 'Seller1 Product' });
    await createProduct(seller2._id, { name: 'Seller2 Product' });
    const res = await request(app).get('/api/products').set(authHeader(token1));
    expect(res.status).toBe(200);
    res.body.forEach((p) => {
      const sellerId = p.sellerId?._id?.toString() ?? p.sellerId?.toString();
      expect(sellerId).toBe(seller1._id.toString());
    });
  });
});
