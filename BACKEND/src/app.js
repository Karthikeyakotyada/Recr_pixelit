import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { connectDB, isDbConnected } from './config/db.js';
import { sanitizeRequest } from './middleware/sanitize.js';
import { globalLimiter } from './middleware/rateLimiters.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import publicRoutes from './routes/publicRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();

// Trust reverse proxy (Vercel / Render / Railway) for accurate rate-limit IPs
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (env.allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      if (!env.isProd && normalized.startsWith('http://localhost:')) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS policy.'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Idempotency-Key'],
  })
);

app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: false, limit: '256kb' }));
app.use(cookieParser());
app.use(sanitizeRequest);
app.use(globalLimiter);

// Ensure database is connected for API requests (except bare root ping)
app.get('/', (_req, res) => {
  res.json({
    success: true,
    service: 'PixelIT Recruitments API',
    version: '1.0.0',
  });
});

// Health endpoint does not force a hanging retry if DB is intentionally down
app.get('/api/v1/health', (_req, res) => {
  const dbReady = isDbConnected();
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    service: 'pixelit-recruitments-api',
    database: dbReady ? 'connected' : 'unavailable',
    emailConfigured: env.isSmtpConfigured,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    if (!isDbConnected()) {
      await connectDB();
    }
    return next();
  } catch (err) {
    return res.status(503).json({
      success: false,
      message: 'Database is temporarily unavailable. Please try again shortly.',
    });
  }
});

app.use('/api/v1', publicRoutes);
app.use('/api/v1/applications', applicationRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
