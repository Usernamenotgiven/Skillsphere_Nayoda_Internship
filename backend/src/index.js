import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import gigRoutes from './routes/gigs.js';
import proposalRoutes from './routes/proposals.js';
import messageRoutes from './routes/messages.js';
import reviewRoutes from './routes/reviews.js';
import notificationRoutes from './routes/notifications.js';
import paymentRoutes from './routes/payments.js';
import adminRoutes from './routes/admin.js';
import Notification from './models/Notification.js';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

// Load environment variables
dotenv.config();

// Connect to Database
connectDB();

const app = express();
const server = http.createServer(app);

// Configure Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Active user sockets mapping (userId -> socketId)
const activeUsers = new Map();

io.on('connection', (socket) => {
  console.log(`Socket Connected: ${socket.id}`);

  // User registers their active session
  socket.on('join_chat', (userId) => {
    activeUsers.set(userId, socket.id);
    console.log(`User ${userId} joined with Socket ${socket.id}`);
  });

  // User sends a message
  socket.on('send_message', async ({ senderId, receiverId, message, fileUrl }) => {
    const receiverSocketId = activeUsers.get(receiverId);

    // If receiver online, deliver message instantly
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('receive_message', {
        sender: senderId,
        message,
        fileUrl,
        createdAt: new Date(),
      });
    }

    try {
      // Create message notification
      const notification = await Notification.create({
        user: receiverId,
        title: 'New Message',
        body: message || 'Sent an attachment',
        type: 'new_message',
        link: '/messages',
      });

      // Broadcast notification in real-time
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('new_notification', notification);
      }
    } catch (err) {
      console.error('Socket notification save failure:', err);
    }
  });

  // Typing indicators
  socket.on('typing', ({ senderId, receiverId, isTyping }) => {
    const receiverSocketId = activeUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('user_typing', { senderId, isTyping });
    }
  });

  // Disconnect
  socket.on('disconnect', () => {
    // Remove user socket connection
    for (const [userId, socketId] of activeUsers.entries()) {
      if (socketId === socket.id) {
        activeUsers.delete(userId);
        console.log(`User ${userId} disconnected`);
        break;
      }
    }
  });
});

// Body Parser Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie Parser Middleware
app.use(cookieParser());

// Helmet Security Headers
app.use(helmet({
  contentSecurityPolicy: false,
}));

// Rate Limiting (DDoS Protection)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes',
  },
});
app.use('/api', limiter);

// Enable CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// Basic Route for testing
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to SkillSphere API' });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/gigs', gigRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5000;

// Listen on HTTP server (which holds Socket.IO and Express)
server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
