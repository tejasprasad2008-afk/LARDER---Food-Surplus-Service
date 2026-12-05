const IST_TIMEZONE = 'Asia/Kolkata';
const MS_PER_MINUTE = 60_000;
const LAST_CALL_MINUTES = 45;
const EAT_SOON_MINUTES = 120;

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const time12hFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIMEZONE,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

/**
 * Formats a "made at" timestamp into friendly IST 12-hour text
 * such as "Made today at 4:30 PM" or "Made yesterday at 5:00 PM".
 *
 * @param {Date | string | number} madeAt - When the food was prepared.
 * @param {Date | string | number} [now=new Date()] - Reference timestamp.
 * @returns {string} Friendly freshness preparation label.
 */
export function formatMadeAt(madeAt, now = new Date()) {
  const madeDate = new Date(madeAt);
  const nowDate = new Date(now);
  if (Number.isNaN(madeDate.getTime()) || Number.isNaN(nowDate.getTime())) {
    throw new Error('Invalid timestamp provided to formatMadeAt');
  }

  const madeKey = dateKeyFormatter.format(madeDate);
  const todayKey = dateKeyFormatter.format(nowDate);
  const yesterdayKey = dateKeyFormatter.format(new Date(nowDate.getTime() - 24 * 60 * 60 * 1000));
  const timeText = time12hFormatter.format(madeDate).toUpperCase();

  if (madeKey === todayKey) return `Made today at ${timeText}`;
  if (madeKey === yesterdayKey) return `Made yesterday at ${timeText}`;
  return `Made on ${madeKey} at ${timeText}`;
}

/**
 * Computes the best-before freshness indicator for a surplus listing.
 *
 * @param {object} params
 * @param {Date | string | number} params.bestBefore - Best-before timestamp.
 * @param {Date | string | number} params.pickupEnd - Pickup window end timestamp.
 * @param {Date | string | number} [params.now=new Date()] - Evaluation timestamp.
 * @returns {{ code: 'fresh' | 'eat_soon' | 'last_call' | 'expired', label: string }} Freshness status.
 */
export function getFreshnessStatus({ bestBefore, pickupEnd, now = new Date() }) {
  const bestBeforeMs = new Date(bestBefore).getTime();
  const pickupEndMs = new Date(pickupEnd).getTime();
  const nowMs = new Date(now).getTime();

  if (Number.isNaN(bestBeforeMs) || Number.isNaN(pickupEndMs) || Number.isNaN(nowMs)) {
    throw new Error('Invalid timestamp provided to getFreshnessStatus');
  }

  const effectiveEndMs = Math.min(bestBeforeMs, pickupEndMs);
  const remainingMinutes = (effectiveEndMs - nowMs) / MS_PER_MINUTE;

  if (remainingMinutes <= 0) return { code: 'expired', label: 'Expired' };
  if (remainingMinutes <= LAST_CALL_MINUTES) return { code: 'last_call', label: 'Last call' };
  if (remainingMinutes <= EAT_SOON_MINUTES) return { code: 'eat_soon', label: 'Eat soon' };
  return { code: 'fresh', label: 'Fresh' };
}
