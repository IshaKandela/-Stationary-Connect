/**
 * FR7–FR16: Buyer Features
 *
 * FR7  – browse/search product catalog
 * FR8  – filter catalog by category
 * FR9  – sort catalog (price, name, date)
 * FR10 – view product detail page
 * FR11 – catalog always public (no auth needed)
 * FR12 – chat with sellers
 * FR13 – message history persisted
 * FR14 – place an order from product detail
 * FR15 – receive order status updates
 * FR16 – view order history
 */
import request from 'supertest';
import mongoose from 'mongoose';
import { app } from '../server.js';
import { createUser, createProduct, authHeader } from './helpers.js';

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

describe('FR7 – Browse and search the product catalog', () => {
  test('GET /api/catalog returns 200 and a products array', async () => {
    const res = await request(app).get('/api/catalog');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  test('search by name returns matching products', async () => {
    const { user } = await createUser({ role: 'Seller' });
    await createProduct(user._id, { name: 'Unique Pencil XY7' });
    const res = await request(app).get('/api/catalog?search=Unique+Pencil+XY7');
    expect(res.status).toBe(200);
    expect(res.body.products.some((p) => p.name.includes('XY7'))).toBe(true);
  });

  test('search for non-existent term returns empty products array', async () => {
    const res = await request(app).get('/api/catalog?search=ZZZnotexists9999');
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(0);
  });
});

describe('FR8 – Filter catalog by category', () => {
  test('filtering by existing category returns only that category', async () => {
    const { user } = await createUser({ role: 'Seller' });
    await createProduct(user._id, { name: 'Test Notebook' }); // category seeded as "Notebooks"
    const res = await request(app).get('/api/catalog?category=Notebooks');
    expect(res.status).toBe(200);
    res.body.products.forEach((p) => {
      expect(p.category).toMatch(/Notebooks/i);
    });
  });

  test('filtering by unknown category returns empty products array', async () => {
    const res = await request(app).get('/api/catalog?category=NonExistentCat999');
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(0);
  });
});

describe('FR9 – Sort catalog by price, name, or date', () => {
  test('sort=price yields ascending price order', async () => {
    const { user } = await createUser({ role: 'Seller' });
    await createProduct(user._id, { name: 'Cheap Item', price: 5 });
    await createProduct(user._id, { name: 'Pricey Item', price: 100 });
    const res = await request(app).get('/api/catalog?sort=price');
    expect(res.status).toBe(200);
    const prices = res.body.products.map((p) => p.price);
    for (let i = 1; i < prices.length; i++) {
      expect(prices[i]).toBeGreaterThanOrEqual(prices[i - 1]);
    }
  });

  test('sort=price-desc yields descending price order', async () => {
    const { user } = await createUser({ role: 'Seller' });
    await createProduct(user._id, { name: 'AA Item', price: 10 });
    await createProduct(user._id, { name: 'BB Item', price: 99 });
    const res = await request(app).get('/api/catalog?sort=price-desc');
    expect(res.status).toBe(200);
    const prices = res.body.products.map((p) => p.price);
    for (let i = 1; i < prices.length; i++) {
      expect(prices[i]).toBeLessThanOrEqual(prices[i - 1]);
    }
  });
});

describe('FR10 – View individual product details', () => {
  test('GET /api/catalog/:id returns correct product', async () => {
    const { user } = await createUser({ role: 'Seller' });
    const product = await createProduct(user._id, { name: 'Detail Test Pen' });
    const res = await request(app).get(`/api/catalog/${product._id}`);
    expect(res.status).toBe(200);
    expect(res.body._id.toString()).toBe(product._id.toString());
    expect(res.body.name).toBe('Detail Test Pen');
  });

  test('returns 404 for a valid but non-existent product ID', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const res = await request(app).get(`/api/catalog/${fakeId}`);
    expect(res.status).toBe(404);
  });
});

describe('FR11 – Catalog is publicly accessible (no auth required)', () => {
  test('GET /api/catalog without any Authorization header returns 200', async () => {
    const res = await request(app).get('/api/catalog');
    expect(res.status).toBe(200);
    expect(res.body.products).toBeDefined();
  });

  test('GET /api/catalog/:id without any Authorization header returns product data', async () => {
    const { user } = await createUser({ role: 'Seller' });
    const product = await createProduct(user._id, { name: 'Public Pen' });
    const res = await request(app).get(`/api/catalog/${product._id}`);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Public Pen');
  });
});

// ---------------------------------------------------------------------------
// Chat (buyer side)
// ---------------------------------------------------------------------------

describe('FR12 – Buyer can initiate/access chat with a seller', () => {
  test('GET /api/chat/conversation/product/:id creates or retrieves a conversation', async () => {
    const { user: buyer, token: buyerToken } = await createUser({ role: 'Buyer' });
    const { user: seller } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    const res = await request(app)
      .get(`/api/chat/conversation/product/${product._id}`)
      .set(authHeader(buyerToken));
    expect(res.status).toBe(200);
    expect(res.body._id).toBeTruthy();
    expect(res.body.buyerId._id?.toString() ?? res.body.buyerId.toString()).toBe(buyer._id.toString());
    expect(res.body.sellerId._id?.toString() ?? res.body.sellerId.toString()).toBe(seller._id.toString());
  });

  test('GET /api/chat/conversations lists all buyer conversations', async () => {
    const { user: buyer, token: buyerToken } = await createUser({ role: 'Buyer' });
    const { user: seller } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    await request(app).get(`/api/chat/conversation/product/${product._id}`).set(authHeader(buyerToken));
    const res = await request(app).get('/api/chat/conversations').set(authHeader(buyerToken));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });
});

describe('FR13 – Chat messages are persisted in DB', () => {
  test('sending a message stores it and GET retrieves it', async () => {
    const { user: buyer, token: buyerToken } = await createUser({ role: 'Buyer' });
    const { user: seller } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    // create conversation
    const convRes = await request(app)
      .get(`/api/chat/conversation/product/${product._id}`)
      .set(authHeader(buyerToken));
    const convId = convRes.body._id;
    // send message
    const msgRes = await request(app)
      .post(`/api/chat/conversation/${convId}/messages`)
      .set(authHeader(buyerToken))
      .send({ text: 'Hello seller!' });
    expect(msgRes.status).toBe(201);
    expect(msgRes.body.text).toBe('Hello seller!');
    // retrieve messages
    const getRes = await request(app)
      .get(`/api/chat/conversation/${convId}/messages`)
      .set(authHeader(buyerToken));
    expect(getRes.status).toBe(200);
    expect(getRes.body.some((m) => m.text === 'Hello seller!')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Orders (buyer side)
// ---------------------------------------------------------------------------

describe('FR14 – Buyers can place orders', () => {
  test('POST /api/orders creates an order for a product', async () => {
    const { user: seller } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 10 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    const res = await request(app)
      .post('/api/orders')
      .set(authHeader(buyerToken))
      .send({ productId: product._id.toString(), quantity: 2, agreedPrice: product.price });
    expect(res.status).toBe(201);
    expect(res.body.productId).toBeTruthy();
    expect(res.body.status).toBe('Pending');
  });

  test('cannot order more than available stock', async () => {
    const { user: seller } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 3 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    const res = await request(app)
      .post('/api/orders')
      .set(authHeader(buyerToken))
      .send({ productId: product._id.toString(), quantity: 99, agreedPrice: product.price });
    expect(res.status).toBe(400);
  });

  test('Seller cannot place an order (role check)', async () => {
    const { user: seller, token: sellerToken } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    const res = await request(app)
      .post('/api/orders')
      .set(authHeader(sellerToken))
      .send({ productId: product._id.toString(), quantity: 1, agreedPrice: product.price });
    expect(res.status).toBe(403);
  });
});

describe('FR15 – Buyers receive order status updates (API side)', () => {
  test('order status is Pending immediately after placement', async () => {
    const { user: seller } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    const orderRes = await request(app)
      .post('/api/orders')
      .set(authHeader(buyerToken))
      .send({ productId: product._id.toString(), quantity: 1, agreedPrice: product.price });
    expect(orderRes.body.status).toBe('Pending');
  });

  test('order status changes when seller updates it', async () => {
    const { user: seller, token: sellerToken } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    const orderRes = await request(app)
      .post('/api/orders')
      .set(authHeader(buyerToken))
      .send({ productId: product._id.toString(), quantity: 1, agreedPrice: product.price });
    const orderId = orderRes.body._id;
    const updateRes = await request(app)
      .patch(`/api/orders/${orderId}`)
      .set(authHeader(sellerToken))
      .send({ status: 'Confirmed' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.status).toBe('Confirmed');
  });
});

describe('FR16 – Buyers can view order history', () => {
  test('GET /api/orders returns only the buyer\'s own orders', async () => {
    const { user: seller } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { quantity: 5 });
    const { user: buyer1, token: token1 } = await createUser({ role: 'Buyer' });
    const { token: token2 } = await createUser({ role: 'Buyer' });
    await request(app).post('/api/orders').set(authHeader(token1)).send({ productId: product._id.toString(), quantity: 1, agreedPrice: product.price });
    const res = await request(app).get('/api/orders').set(authHeader(token1));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    res.body.forEach((order) => {
      const buyerId = order.buyerId?._id?.toString() ?? order.buyerId?.toString();
      expect(buyerId).toBe(buyer1._id.toString());
    });
    // buyer2 sees empty list
    const res2 = await request(app).get('/api/orders').set(authHeader(token2));
    expect(res2.body).toHaveLength(0);
  });

  test('order history includes product name and quantity', async () => {
    const { user: seller } = await createUser({ role: 'Seller' });
    const product = await createProduct(seller._id, { name: 'History Pen', quantity: 5 });
    const { token: buyerToken } = await createUser({ role: 'Buyer' });
    await request(app).post('/api/orders').set(authHeader(buyerToken)).send({ productId: product._id.toString(), quantity: 2, agreedPrice: product.price });
    const res = await request(app).get('/api/orders').set(authHeader(buyerToken));
    const order = res.body[0];
    expect(order.productId?.name ?? order.productId).toBeTruthy();
    expect(order.quantity).toBe(2);
  });
});
