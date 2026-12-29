import { describe, expect, it } from 'vitest';
import { toneOf } from '../src/components/ui/useBackdropTone.js';

describe('toneOf', () => {
  it('reads dark and light backgrounds', () => {
    expect(toneOf('rgb(77, 24, 31)')).toBe('dark');
    expect(toneOf('rgb(239, 223, 204)')).toBe('light');
  });

  it('ignores see-through backgrounds', () => {
    expect(toneOf('rgba(0, 0, 0, 0)')).toBeNull();
    expect(toneOf('transparent')).toBeNull();
  });
});
