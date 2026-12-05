import { incrementRateLimit } from '../data/rateLimitData.js';
import { AppError } from '../utils/AppError.js';

/**
 * Postgres-backed fixed-window rate limiter suitable for serverless functions.
 * @param {object} options
 * @param {string} options.keyPrefix - Logical route group prefix.
 * @param {number} [options.windowSeconds=60] - Window duration in seconds.
 * @param {number} [options.maxRequests=30] - Maximum requests allowed per window.
 * @returns {import('express').RequestHandler}
 */
export function rateLimit({ keyPrefix, windowSeconds = 60, maxRequests = 30 }) {
  return async (req, _res, next) => {
    try {
      const windowMs = windowSeconds * 1000;
      const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
      const actor = req.user?.id || req.ip || 'anonymous';
      const key = `${keyPrefix}:${actor}`;

      const count = await incrementRateLimit({ key, windowStart });
      if (count > maxRequests) {
        throw new AppError(
          'Too many requests. Please wait a moment and try again.',
          429,
          'RATE_LIMITED'
        );
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
