import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

import { connectDB, ensureDbConnected } from './config/db.js';
import authRoutes from './routes/auth.js';
import peopleRoutes from './routes/people.js';
import newsRoutes from './routes/news.js';
import publicationsRoutes from './routes/publications.js';
import settingsRoutes from './routes/settings.js';
import uploadRoutes from './routes/upload.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5001;

app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict CORS configuration (env-driven + safe wildcard matching)
const defaultOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'https://research-lab-website.netlify.app',
  'https://*.netlify.app',
];

const allowedOrigins = (process.env.CORS_ORIGINS || defaultOrigins.join(','))
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

function isOriginAllowed(origin) {
  return allowedOrigins.some((pattern) => {
    if (pattern.includes('*')) {
      // Escape regex metacharacters except '*', then anchor ^...$ and disallow '/' or '@' in wildcard segment
      const escaped = pattern
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '[a-zA-Z0-9-]+');
      return new RegExp(`^${escaped}$`).test(origin);
    }
    return pattern === origin;
  });
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'), false);
    },
    credentials: true,
  })
);

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again shortly.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please wait 15 minutes and try again.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);

// Body & cookie parsers
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Static files (local dev fallback)
app.use(express.static(path.join(__dirname, '../public')));

// Health check endpoints (no DB required)
app.get('/api/test', (_req, res) => {
  res.json({ message: 'Server is working!', status: 'ok' });
});

app.get('/', (_req, res) => {
  res.json({
    message: 'Research Lab API Server',
    status: 'running',
    endpoints: {
      health: '/api/test',
      auth: '/api/auth',
      people: '/api/people',
      news: '/api/news',
      publications: '/api/publications',
      settings: '/api/settings',
      upload: '/api/upload',
    },
  });
});

// Ensure MongoDB connection is ready for all database-backed routes (Vercel serverless safe)
app.use('/api/auth', ensureDbConnected, authRoutes);
app.use('/api/people', ensureDbConnected, peopleRoutes);
app.use('/api/news', ensureDbConnected, newsRoutes);
app.use('/api/publications', ensureDbConnected, publicationsRoutes);
app.use('/api/settings', ensureDbConnected, settingsRoutes);
app.use('/api/upload', ensureDbConnected, uploadRoutes);

// 404 handler for unknown API endpoints
app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  if (err.message === 'Origin not allowed by CORS policy') {
    return res.status(403).json({ message: err.message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier' });
  }
  if (err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message || err.message;
    return res.status(400).json({ message: firstMsg });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      message: `A record with this ${field} already exists`,
    });
  }

  console.error('Unhandled API error:', err);
  res.status(err.status || 500).json({
    message:
      process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message || 'Internal server error',
  });
});

// Start locally; Vercel imports default export directly
if (process.env.NODE_ENV !== 'production') {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
      });
    })
    .catch((error) => {
      console.error('Initial MongoDB connection failed (server starting anyway):', error.message);
      app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
      });
    });
}

export default app;
