import { formatMadeAt, getFreshnessStatus } from '../src/utils/freshness.js';

describe('getFreshnessStatus', () => {
  const now = new Date('2026-12-05T12:00:00.000Z');

  it('returns Fresh when > 120 minutes remain', () => {
    const res = getFreshnessStatus({
      bestBefore: new Date(now.getTime() + 180 * 60_000),
      pickupEnd: new Date(now.getTime() + 240 * 60_000),
      now,
    });
    expect(res).toEqual({ code: 'fresh', label: 'Fresh' });
  });

  it('returns Eat soon when <= 120 minutes remain', () => {
    const res = getFreshnessStatus({
      bestBefore: new Date(now.getTime() + 90 * 60_000),
      pickupEnd: new Date(now.getTime() + 180 * 60_000),
      now,
    });
    expect(res).toEqual({ code: 'eat_soon', label: 'Eat soon' });
  });

  it('returns Last call when <= 45 minutes remain', () => {
    const res = getFreshnessStatus({
      bestBefore: new Date(now.getTime() + 120 * 60_000),
      pickupEnd: new Date(now.getTime() + 30 * 60_000),
      now,
    });
    expect(res).toEqual({ code: 'last_call', label: 'Last call' });
  });

  it('returns Expired when past bestBefore or pickupEnd', () => {
    const res = getFreshnessStatus({
      bestBefore: new Date(now.getTime() - 5 * 60_000),
      pickupEnd: new Date(now.getTime() + 60 * 60_000),
      now,
    });
    expect(res).toEqual({ code: 'expired', label: 'Expired' });
  });
});

describe('formatMadeAt', () => {
  it('formats same-day IST timestamp with 12-hour clock', () => {
    // 11:00 UTC == 16:30 IST (4:30 PM)
    const label = formatMadeAt('2026-12-05T11:00:00.000Z', '2026-12-05T12:00:00.000Z');
    expect(label).toMatch(/^Made today at 4:30\s?PM$/i);
  });

  it('formats yesterday IST timestamp', () => {
    const label = formatMadeAt('2026-12-04T11:00:00.000Z', '2026-12-05T12:00:00.000Z');
    expect(label).toMatch(/^Made yesterday at 4:30\s?PM$/i);
  });
});
