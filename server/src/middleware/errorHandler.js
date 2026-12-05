import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';

/**
 * Central Express error-handling middleware returning a consistent JSON envelope.
 * Never leaks stack traces or internal details in production.
 * @param {Error} err - Caught error instance.
 * @param {import('express').Request} _req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} _next - Express next function.
 */
export function errorHandler(err, _req, res, _next) {
  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : 500;
  const code = isAppError ? err.code : 'INTERNAL_ERROR';
  const message =
    isAppError || config.nodeEnv !== 'production'
      ? err.message || 'An unexpected error occurred'
      : 'An unexpected error occurred';

  if (statusCode >= 500 && config.nodeEnv !== 'test') {
    console.error(`[${code}]`, err.message);
  }

  const payload = {
    success: false,
    error: {
      code,
      message,
    },
  };

  if (isAppError && err.details) {
    payload.error.details = err.details;
  }

  res.status(statusCode).json(payload);
}
