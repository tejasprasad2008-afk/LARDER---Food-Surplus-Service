import { MOCK } from '../mock/isMock.js';

const API_BASE = '/api';

/**
 * Performs a JSON request against the Express API and throws on error responses.
 * @param {string} path - API path starting with '/'.
 * @param {RequestInit & { token?: string }} [options] - Fetch options and optional Bearer token.
 * @returns {Promise<unknown>} Parsed `data` payload from API envelope.
 */
export async function apiRequest(path, options = {}) {
  // Literal env check so production builds drop the mock backend entirely.
  if (import.meta.env.VITE_MOCK === 'true' && MOCK) {
    const [{ mockRequest }, { getDemoUser }] = await Promise.all([
      import('../mock/mockApi.js'),
      import('../mock/session.js'),
    ]);
    return mockRequest(path, options, options.token ? getDemoUser() : null);
  }

  const { token, headers, ...rest } = options;
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...headers,
    },
    ...rest,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload.data;
}
