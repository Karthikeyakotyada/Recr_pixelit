import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  // Zod validation error
  if (err instanceof ZodError) {
    const fieldErrors = {};
    for (const issue of err.issues) {
      const path = issue.path.join('.') || 'form';
      if (!fieldErrors[path]) fieldErrors[path] = issue.message;
    }
    return res.status(400).json({
      success: false,
      message: 'Validation failed. Please check the highlighted fields.',
      errors: fieldErrors,
    });
  }

  // Mongo duplicate key error
  if (err?.code === 11000) {
    const keyField = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `A record with this ${keyField} already exists.`,
    });
  }

  // Mongoose cast / validation errors
  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format.',
    });
  }

  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid data provided.',
    });
  }

  // Mongo connectivity errors
  if (
    err?.name === 'MongoServerSelectionError' ||
    err?.name === 'MongoNetworkError' ||
    err?.name === 'MongooseServerSelectionError'
  ) {
    return res.status(503).json({
      success: false,
      message: 'Database is temporarily unavailable. Please try again in a moment.',
    });
  }

  const statusCode = Number(err?.statusCode) || 500;
  const message =
    statusCode >= 500 && env.isProd
      ? 'An unexpected server error occurred.'
      : err?.message || 'Request failed.';

  if (statusCode >= 500) {
    console.error('[Error]', err?.message || err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
}
