import { computeCurrentPrice } from '../src/utils/pricing.js';

describe('computeCurrentPrice', () => {
  const dropStart = '2026-12-05T14:00:00.000Z';
  const pickupEnd = '2026-12-05T18:00:00.000Z'; // 4-hour window

  it('returns startPrice before dropStart', () => {
    const price = computeCurrentPrice({
      startPrice: 200,
      floorPrice: 100,
      dropStart,
      pickupEnd,
      now: '2026-12-05T13:30:00.000Z',
    });
    expect(price).toBe(200);
  });

  it('returns midway linear price halfway through window', () => {
    const price = computeCurrentPrice({
      startPrice: 200,
      floorPrice: 100,
      dropStart,
      pickupEnd,
      now: '2026-12-05T16:00:00.000Z',
    });
    expect(price).toBe(150);
  });

  it('returns floorPrice exactly at pickupEnd', () => {
    const price = computeCurrentPrice({
      startPrice: 200,
      floorPrice: 100,
      dropStart,
      pickupEnd,
      now: pickupEnd,
    });
    expect(price).toBe(100);
  });

  it('clamps to floorPrice after pickupEnd', () => {
    const price = computeCurrentPrice({
      startPrice: 200,
      floorPrice: 100,
      dropStart,
      pickupEnd,
      now: '2026-12-05T20:00:00.000Z',
    });
    expect(price).toBe(100);
  });

  it('returns price when startPrice equals floorPrice', () => {
    const price = computeCurrentPrice({
      startPrice: 120,
      floorPrice: 120,
      dropStart,
      pickupEnd,
      now: '2026-12-05T16:00:00.000Z',
    });
    expect(price).toBe(120);
  });

  it('throws on invalid price bounds or timestamps', () => {
    expect(() =>
      computeCurrentPrice({
        startPrice: 100,
        floorPrice: 150,
        dropStart,
        pickupEnd,
      })
    ).toThrow(/Invalid price bounds/);

    expect(() =>
      computeCurrentPrice({
        startPrice: 150,
        floorPrice: 100,
        dropStart: 'bad-date',
        pickupEnd,
      })
    ).toThrow(/Invalid timestamp/);
  });
});
