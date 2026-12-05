import { config } from '../config/env.js';

/**
 * Returns service health status and current server timestamp.
 * @param {import('express').Request} _req - Express request.
 * @param {import('express').Response} res - Express response.
 */
export function getHealth(_req, res) {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      env: config.nodeEnv,
    },
  });
}
