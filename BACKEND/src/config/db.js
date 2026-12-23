import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

let cached = globalThis.__pixelitMongoCache;
if (!cached) {
  cached = globalThis.__pixelitMongoCache = { conn: null, promise: null };
}

mongoose.set('strictQuery', true);

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export async function connectDB() {
  if (cached.conn && isDbConnected()) {
    return cached.conn;
  }

  if (!env.mongoUri) {
    const err = new Error('MONGODB_URI is not configured.');
    err.statusCode = 503;
    throw err;
  }

  if (!cached.promise) {
    const connectOptions = {
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
    };

    const connectWithSrvFallback = async () => {
      try {
        return await mongoose.connect(env.mongoUri, connectOptions);
      } catch (err) {
        if (
          env.mongoUri.startsWith('mongodb+srv://') &&
          /querySrv\s+(ECONNREFUSED|ETIMEOUT|ENOTFOUND)/i.test(err.message || '')
        ) {
          console.warn('[DB] Local DNS refused SRV lookup; retrying with 8.8.8.8 / 1.1.1.1...');
          dns.setServers(['8.8.8.8', '1.1.1.1']);
          return await mongoose.connect(env.mongoUri, connectOptions);
        }
        throw err;
      }
    };

    cached.promise = connectWithSrvFallback()
      .then((m) => {
        console.log('[DB] Connected to MongoDB');
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        console.error('[DB] Connection failed:', err.message);
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (err) {
    cached.promise = null;
    cached.conn = null;
    throw err;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
}
