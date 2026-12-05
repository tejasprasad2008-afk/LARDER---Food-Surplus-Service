import pg from 'pg';
import { config } from '../config/env.js';

const { Pool } = pg;

let poolInstance = null;

/**
 * Determines whether SSL should be enabled for a PostgreSQL connection string.
 * @param {string} connectionString - PostgreSQL URI.
 * @returns {boolean | { rejectUnauthorized: boolean }} SSL option for pg.Pool.
 */
export function resolveSslOption(connectionString) {
  if (!connectionString) return false;
  const isLocal = connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
  if (isLocal && !connectionString.includes('sslmode=require')) {
    return false;
  }
  return { rejectUnauthorized: false };
}

/**
 * Returns a shared pg.Pool instance configured from DATABASE_URL.
 * @param {string} [connectionString] - Optional override for testing.
 * @returns {pg.Pool} PostgreSQL connection pool.
 */
export function getPool(connectionString = config.databaseUrl) {
  if (!connectionString) {
    throw new Error('DATABASE_URL is required to connect to PostgreSQL');
  }

  if (!poolInstance || connectionString !== config.databaseUrl) {
    const pool = new Pool({
      connectionString,
      ssl: resolveSslOption(connectionString),
      max: 10,
      idleTimeoutMillis: 30000,
    });
    if (connectionString === config.databaseUrl) {
      poolInstance = pool;
    }
    return pool;
  }

  return poolInstance;
}

/**
 * Closes the shared database pool (used in tests and CLI scripts).
 */
export async function closePool() {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}
