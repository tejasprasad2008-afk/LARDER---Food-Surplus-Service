import crypto from 'node:crypto';

// Excludes ambiguous characters 0, O, 1, I
const PICKUP_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const PICKUP_CODE_LENGTH = 6;

/**
 * Generates a cryptographically secure 6-character pickup code
 * without ambiguous characters (0/O/1/I).
 *
 * @returns {string} 6-character uppercase pickup code.
 */
export function generatePickupCode() {
  let code = '';
  for (let i = 0; i < PICKUP_CODE_LENGTH; i += 1) {
    const idx = crypto.randomInt(0, PICKUP_ALPHABET.length);
    code += PICKUP_ALPHABET[idx];
  }
  return code;
}
