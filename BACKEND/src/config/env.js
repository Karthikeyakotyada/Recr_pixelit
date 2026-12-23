import dotenv from 'dotenv';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

const parseOrigins = (raw) => {
  if (!raw) return ['http://localhost:5173', 'http://localhost:4173'];
  return raw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : 'dev-only-jwt-secret-change-in-production-32chars'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  trackingTokenSecret:
    process.env.TRACKING_TOKEN_SECRET ||
    (isProd ? '' : 'dev-only-tracking-secret-change-in-production-32'),
  cookieSecure: process.env.COOKIE_SECURE === 'true' || isProd,
  allowedOrigins: parseOrigins(process.env.FRONTEND_ORIGIN),
  defaultCycle: process.env.DEFAULT_RECRUITMENT_CYCLE || '2026-S1',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'PixelIT Recruitments <pixelitkalasalingam@gmail.com>',
  },
  isSmtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
  seedAdmin: {
    name: process.env.SEED_ADMIN_NAME || '',
    username: process.env.SEED_ADMIN_USERNAME || '',
    email: process.env.SEED_ADMIN_EMAIL || '',
    password: process.env.SEED_ADMIN_PASSWORD || '',
  },
};

export function assertCriticalEnv() {
  const missing = [];
  if (env.isProd) {
    if (!env.mongoUri) missing.push('MONGODB_URI');
    if (!env.jwtSecret || env.jwtSecret.length < 24) missing.push('JWT_SECRET (>= 24 chars)');
    if (!env.trackingTokenSecret || env.trackingTokenSecret.length < 24) {
      missing.push('TRACKING_TOKEN_SECRET (>= 24 chars)');
    }
  }
  if (missing.length) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }
}
