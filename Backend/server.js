require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { getDbError } = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const aiRoutes = require('./routes/aiRoutes');

const app = express();

// Middleware to handle CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Connect Database
connectDB();

// Middleware
app.use(express.json({ limit: '1mb' }));

// Health check: also reports whether the database is reachable and why not.
// Open /api/health in a browser to diagnose deployment problems.
app.get('/api/health', async (req, res) => {
  const conn = await connectDB();
  res.status(conn ? 200 : 503).json({
    status: conn ? 'ok' : 'error',
    database: conn ? 'connected' : 'disconnected',
    ...(conn ? {} : { reason: getDbError() }),
    env: {
      MONGODB_URI: Boolean(process.env.MONGODB_URI),
      JWT_SECRET: Boolean(process.env.JWT_SECRET),
      GEMINI_API_KEY: Boolean(process.env.GEMINI_API_KEY),
      SMTP_USER: Boolean(process.env.SMTP_USER),
      SMTP_PASS: Boolean(process.env.SMTP_PASS),
    },
  });
});

// Make sure the database is connected before handling API requests
app.use(async (req, res, next) => {
  const conn = await connectDB();
  if (!conn) {
    return res.status(503).json({
      message: `Database unavailable: ${getDbError() || 'please try again shortly.'}`,
    });
  }
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: 'JWT_SECRET is not set on the server.' });
  }
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/ai', aiRoutes);

// Unknown API routes
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler (e.g. malformed JSON bodies)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    message: status === 400 ? 'Invalid request body' : 'Server error',
  });
});

// Start Server
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = app;
