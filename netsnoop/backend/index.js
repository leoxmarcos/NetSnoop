const express = require('express');
const { WebSocketServer } = require('ws');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const authMiddleware = require('./src/middleware/authMiddleware');
const authRoutes = require('./src/routes/auth');
const apiRoutes = require('./src/routes/api');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8000;

// Connect to PostgreSQL
prisma.$connect()
  .then(() => console.log('PostgreSQL Database connected via Prisma'))
  .catch(err => console.error('Database connection error:', err));

// Mount auth routes
app.use('/api', authRoutes);

// Protected API routes
app.use('/api', authMiddleware, apiRoutes);

// Protected basic route
app.get('/api/status', authMiddleware, (req, res) => {
  res.json({ status: 'running', user: req.user });
});

const server = app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

// Setup WebSocket server
const wss = new WebSocketServer({ server });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');

  if (!token) {
    console.log('WS Connection rejected: No token');
    ws.close(4001, 'Unauthorized');
    return;
  }

  try {
    jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key');
    console.log('New authenticated client connected');
    ws.send(JSON.stringify({ type: 'welcome', message: 'Connected to NetSnoop WebSocket server' }));
    
    ws.on('message', async (message) => {
      // Handle messages if needed
    });

  } catch (err) {
    console.log('WS Connection rejected: Invalid token');
    ws.close(4001, 'Unauthorized');
  }
});
