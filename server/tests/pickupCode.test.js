import { generatePickupCode } from '../src/utils/pickupCode.js';

describe('generatePickupCode', () => {
  it('generates a 6-character code without ambiguous characters (0, O, 1, I)', () => {
    for (let i = 0; i < 50; i += 1) {
      const code = generatePickupCode();
      expect(code).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
      expect(code).not.toMatch(/[0O1I]/);
    }
  });

  it('generates distinct codes across consecutive calls', () => {
    const codes = new Set(Array.from({ length: 20 }, () => generatePickupCode()));
    expect(codes.size).toBeGreaterThan(15);
  });
});
