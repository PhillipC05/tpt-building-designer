/**
 * Storey sweep: builds real designs, so keep the range small to stay fast.
 */

import { describe, it, expect } from 'vitest';
import { sweepStoreys } from '../src/core/StoreySweep.js';

describe('sweepStoreys', () => {
  it('returns one row per storey count with intensities and a front flag', () => {
    const rows = sweepStoreys({ from: 10, to: 14, step: 2 });
    expect(rows.map(r => r.storeys)).toEqual([10, 12, 14]);
    for (const r of rows) {
      expect(r.lettableArea).toBeGreaterThan(0);
      expect(r.costPerM2).toBeGreaterThan(0);
      expect(r.carbonPerM2).toBeGreaterThan(0);
      expect(typeof r.onFront).toBe('boolean');
    }
  }, 60000);

  it('rejects an invalid range', () => {
    expect(() => sweepStoreys({ from: 20, to: 10, step: 1 })).toThrow(/sweep range/);
    expect(() => sweepStoreys({ from: 1.5, to: 10, step: 1 })).toThrow(/whole numbers/);
  });
});
