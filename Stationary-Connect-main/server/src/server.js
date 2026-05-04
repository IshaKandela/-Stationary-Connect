import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import categoriesRoutes from './routes/categories.js';
import catalogRoutes from './routes/catalog.js';
import ordersRoutes from './routes/orders.js';
import chatRoutes from './routes/chat.js';
import adminRoutes from './routes/admin.js';
import { connectDB } from './config/db.js';
import { ensurePredefinedCategories } from './models/Category.js';
import { ensureAdmin } from './models/User.js';
import { PORT } from './config/index.js';

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: '*' },
});

app.set('io', io);

app.use(cors());
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
    ...(err.errors && { errors: err.errors }),
  });
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('joinUserRoom', (userId) => {
    if (userId) socket.join(`user:${userId}`);
  });
  socket.on('joinConversation', (conversationId) => {
    if (conversationId) socket.join(`conv:${conversationId}`);
  });
  socket.on('typing', ({ conversationId, userId }) => {
    if (conversationId) {
      socket.to(`conv:${conversationId}`).emit('userTyping', { userId });
    }
  });
  socket.on('disconnect', () => console.log('Client disconnected:', socket.id));
});

if (process.env.NODE_ENV !== 'test') {
  connectDB().then(async () => {
    await ensurePredefinedCategories();
    await ensureAdmin();
    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  });
}

export { app, httpServer, io };
