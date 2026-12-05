const API_BASE = '/api';

/**
 * Performs a JSON request against the Express API and throws on error responses.
 * @param {string} path - API path starting with '/'.
 * @param {RequestInit} [options] - Fetch options.
 * @returns {Promise<unknown>} Parsed `data` payload from API envelope.
 */
export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload.data;
}
