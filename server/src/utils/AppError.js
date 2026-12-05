/**
 * Application error with HTTP status code and machine-readable error code.
 */
export class AppError extends Error {
  /**
   * @param {string} message - Safe error message for clients.
   * @param {number} [statusCode=500] - HTTP status code.
   * @param {string} [code='INTERNAL_ERROR'] - Machine-readable error code.
   * @param {unknown} [details=null] - Optional validation or context details.
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
