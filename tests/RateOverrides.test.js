import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import materialsRegistry from '../src/core/MaterialsRegistry.js';

// Pick a real item from the reference table so the tests do not depend on specific prices
const CATEGORY = 'facade';
const CODE = 'IGU_10_16_8';

describe('item rate overrides', () => {
  beforeEach(() => {
    materialsRegistry.setRateOverrides({});
    materialsRegistry.pricingFactorOverride = 1; // neutral region factor
  });

  afterEach(() => {
    materialsRegistry.setRateOverrides({});
    materialsRegistry.pricingFactorOverride = null;
  });

  it('getRate returns the reference rate when no override is set', () => {
    const reference = materialsRegistry.getMaterial(CATEGORY, CODE).cost;
    expect(materialsRegistry.getRate(CATEGORY, CODE)).toBe(reference);
  });

  it('getRate returns the override for that item only', () => {
    const reference = materialsRegistry.getMaterial(CATEGORY, CODE).cost;
    materialsRegistry.setRateOverrides({ [CATEGORY]: { [CODE]: 999 } });
    expect(materialsRegistry.getRate(CATEGORY, CODE)).toBe(999);
    const other = Object.keys(materialsRegistry.materials[CATEGORY]).find(c => c !== CODE);
    expect(materialsRegistry.getRate(CATEGORY, other)).toBe(materialsRegistry.getMaterial(CATEGORY, other).cost);
    expect(reference).not.toBe(999);
  });

  it('calculateLineItem uses the override and still applies the region factor', () => {
    materialsRegistry.setRateOverrides({ [CATEGORY]: { [CODE]: 100 } });
    materialsRegistry.pricingFactorOverride = 1.5;
    const line = materialsRegistry.calculateLineItem(CATEGORY, CODE, 10);
    expect(line.unitCost).toBe(150);
    expect(line.totalCost).toBe(1500);
  });

  it('setRateOverrides ignores non-object input', () => {
    materialsRegistry.setRateOverrides(['not', 'a', 'map']);
    expect(materialsRegistry.rateOverrides).toEqual({});
  });

  it('validateRateOverrides keeps valid rates and reports bad ones', () => {
    const { rates, errors } = materialsRegistry.validateRateOverrides({
      [CATEGORY]: { [CODE]: 250, NOT_A_CODE: 10, 'IGU_10_16_8 ': 5 },
      not_a_category: { X: 1 },
      steel: { '300PLUS': -4 },
    });
    expect(rates).toEqual({ [CATEGORY]: { [CODE]: 250 } });
    expect(errors.some(e => e.includes('unknown item facade/NOT_A_CODE'))).toBe(true);
    expect(errors.some(e => e.includes('unknown category "not_a_category"'))).toBe(true);
    expect(errors.some(e => e.includes('steel/300PLUS: rate must be a positive number'))).toBe(true);
  });

  it('validateRateOverrides rejects non-numeric and non-finite rates', () => {
    const { rates, errors } = materialsRegistry.validateRateOverrides({
      [CATEGORY]: { [CODE]: '250', other: NaN },
    });
    expect(rates).toEqual({});
    expect(errors.length).toBe(2);
  });

  it('validateRateOverrides treats null as no overrides', () => {
    expect(materialsRegistry.validateRateOverrides(null)).toEqual({ rates: {}, errors: [] });
  });

  it('listRates lists every item with its reference rate', () => {
    const rows = materialsRegistry.listRates();
    const row = rows.find(r => r.category === CATEGORY && r.code === CODE);
    expect(row).toBeDefined();
    expect(row.defaultRate).toBe(materialsRegistry.getMaterial(CATEGORY, CODE).cost);
  });
});
