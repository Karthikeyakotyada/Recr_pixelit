import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: admin._id.toString(),
      role: admin.role,
      username: admin.username,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyAdminToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function generateTrackingToken() {
  const raw = crypto.randomBytes(24).toString('base64url');
  return raw;
}

export function hashSecret(value) {
  return crypto
    .createHmac('sha256', env.trackingTokenSecret)
    .update(String(value))
    .digest('hex');
}

export function safeEqualHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

export function generateOtpCode() {
  const num = crypto.randomInt(100000, 1000000);
  return String(num);
}
