/**
 * Computes the current surplus listing price in INR using linear time decay.
 * Falls linearly from startPrice at dropStart down to floorPrice at pickupEnd.
 *
 * @param {object} params
 * @param {number} params.startPrice - Starting discounted price in INR.
 * @param {number} params.floorPrice - Minimum floor price in INR.
 * @param {Date | string | number} params.dropStart - Timestamp when price drop begins.
 * @param {Date | string | number} params.pickupEnd - Timestamp when pickup window ends.
 * @param {Date | string | number} [params.now=new Date()] - Evaluation timestamp.
 * @returns {number} Current price in whole rupees (clamped between floorPrice and startPrice).
 */
export function computeCurrentPrice({
  startPrice,
  floorPrice,
  dropStart,
  pickupEnd,
  now = new Date(),
}) {
  if (!Number.isFinite(startPrice) || !Number.isFinite(floorPrice) || floorPrice > startPrice) {
    throw new Error('Invalid price bounds: floorPrice must be <= startPrice');
  }

  const startMs = new Date(dropStart).getTime();
  const endMs = new Date(pickupEnd).getTime();
  const nowMs = new Date(now).getTime();

  if (Number.isNaN(startMs) || Number.isNaN(endMs) || Number.isNaN(nowMs)) {
    throw new Error('Invalid timestamp provided to computeCurrentPrice');
  }

  if (nowMs <= startMs) return Math.round(startPrice);
  if (nowMs >= endMs || endMs <= startMs) return Math.round(floorPrice);

  const progress = (nowMs - startMs) / (endMs - startMs);
  const rawPrice = startPrice - (startPrice - floorPrice) * progress;
  const rounded = Math.round(rawPrice);

  return Math.max(Math.round(floorPrice), Math.min(Math.round(startPrice), rounded));
}
