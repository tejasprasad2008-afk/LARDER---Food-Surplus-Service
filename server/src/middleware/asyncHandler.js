/**
 * Wraps an async Express route handler so rejected promises pass to errorHandler.
 * @param {Function} fn - Async Express handler (req, res, next).
 * @returns {Function} Wrapped Express middleware.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
