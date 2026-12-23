import app from './app.js';
import { env, assertCriticalEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

async function start() {
  assertCriticalEnv();

  if (env.mongoUri) {
    try {
      await connectDB();
    } catch (err) {
      console.error('[Server] Starting with MongoDB unavailable — API will return 503 until connected.');
    }
  } else {
    console.warn('[Server] MONGODB_URI is not set. Configure BACKEND/.env before handling API requests.');
  }

  const server = app.listen(env.port, () => {
    console.log(`[Server] PixelIT Recruitments API running on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
