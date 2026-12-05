import { getSupabaseAdmin } from '../config/supabase.js';
import { findProfileById } from '../data/profileData.js';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';

let customVerifier = null;

/**
 * Overrides token verification in test environments only.
 * @param {((token: string) => Promise<{ id: string, email?: string } | null>) | null} fn
 */
export function setTokenVerifier(fn) {
  if (config.nodeEnv !== 'test') {
    throw new Error('setTokenVerifier is only allowed in test environment');
  }
  customVerifier = fn;
}

/**
 * Verifies a Supabase JWT access token and returns the authenticated user identity.
 * @param {string} token - Bearer JWT.
 * @returns {Promise<{ id: string, email?: string }>}
 */
export async function verifyAccessToken(token) {
  if (customVerifier) {
    const user = await customVerifier(token);
    if (!user) throw new AppError('Invalid or expired session', 401, 'UNAUTHORIZED');
    return user;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new AppError('Authentication service is not configured', 503, 'AUTH_UNAVAILABLE');
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    throw new AppError('Invalid or expired session', 401, 'UNAUTHORIZED');
  }

  return { id: data.user.id, email: data.user.email };
}

/**
 * Express middleware that verifies the Supabase JWT and attaches req.user.
 * @param {import('express').Request} req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const token = header.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const authUser = await verifyAccessToken(token);
    const profile = await findProfileById(authUser.id);

    req.user = {
      id: authUser.id,
      email: authUser.email || null,
      role: profile?.role || 'customer',
      displayName: profile?.display_name || '',
      onboarded: Boolean(profile?.consent_accepted_at),
    };

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Express middleware factory enforcing one of the allowed user roles.
 * @param {...('customer' | 'business')} allowedRoles
 * @returns {import('express').RequestHandler}
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError('Insufficient permissions for this action', 403, 'FORBIDDEN'));
      return;
    }
    next();
  };
}
