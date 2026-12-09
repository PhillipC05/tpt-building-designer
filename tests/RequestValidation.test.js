/**
 * Unit tests for REST request validation helpers and the code lists they rely on.
 */

import { describe, it, expect } from 'vitest';
import {
  ValidationError, optionalObject, oneOf, optionalNumber,
  REGION_CODES, BOQ_TRADE_CODES, TRADE_PACK_CODES, BUDGET_PRESETS,
} from '../src/core/RequestValidation.js';
import { TradePackGenerator } from '../src/output/TradePackGenerator.js';
import CarbonBudgetMonitor from '../src/modules/CarbonBudgetMonitor.js';
import materialsRegistry from '../src/core/MaterialsRegistry.js';
import { BuildingModel } from '../src/core/BuildingModel.js';

describe('optionalObject', () => {
  it('treats an absent body as an empty object', () => {
    expect(optionalObject(undefined, 'body')).toEqual({});
    expect(optionalObject(null, 'body')).toEqual({});
  });

  it('accepts a plain object', () => {
    expect(optionalObject({ a: 1 }, 'body')).toEqual({ a: 1 });
  });

  it('rejects arrays and scalars', () => {
    expect(() => optionalObject([1, 2], 'body')).toThrow(ValidationError);
    expect(() => optionalObject('text', 'body')).toThrow(/body must be an object/);
  });
});

describe('oneOf', () => {
  it('returns a listed value', () => {
    expect(oneOf('NZ', 'region', REGION_CODES)).toBe('NZ');
  });

  it('rejects an unlisted value and names the field', () => {
    expect(() => oneOf('XX', 'region', REGION_CODES)).toThrow(/region "XX" is not recognised/);
  });

  it('allows absence unless required', () => {
    expect(oneOf(undefined, 'region', REGION_CODES)).toBeUndefined();
    expect(() => oneOf(undefined, 'trade', BOQ_TRADE_CODES, { required: true })).toThrow(/trade is required/);
  });
});

describe('optionalNumber', () => {
  it('accepts numbers and numeric strings in range', () => {
    expect(optionalNumber(30, 'storeys', { min: 1, max: 250 })).toBe(30);
    expect(optionalNumber('12.5', 'lat', { min: -90, max: 90 })).toBe(12.5);
  });

  it('rejects non-numeric values', () => {
    expect(() => optionalNumber('abc', 'lat')).toThrow(/lat must be a number/);
    expect(() => optionalNumber({}, 'lat')).toThrow(/must be a number/);
    expect(() => optionalNumber(Infinity, 'lat')).toThrow(/must be a number/);
  });

  it('enforces range and integer constraints', () => {
    expect(() => optionalNumber(91, 'lat', { min: -90, max: 90 })).toThrow(/between -90 and 90/);
    expect(() => optionalNumber(2.5, 'level', { integer: true })).toThrow(/whole number/);
  });

  it('returns undefined for absent values', () => {
    expect(optionalNumber(undefined, 'lat')).toBeUndefined();
    expect(optionalNumber(null, 'lat')).toBeUndefined();
  });
});

describe('code lists stay in step with the modules they describe', () => {
  it('TRADE_PACK_CODES matches the trade pack generator', () => {
    const generator = new TradePackGenerator({});
    expect([...TRADE_PACK_CODES].sort()).toEqual(Object.keys(generator.defineTradeScopes()).sort());
  });

  it('BUDGET_PRESETS matches the carbon budget monitor', () => {
    expect([...BUDGET_PRESETS].sort()).toEqual(Object.keys(CarbonBudgetMonitor.PRESETS).sort());
  });

  it('every BOQ trade code is accepted by the BOQ generator without error', () => {
    const building = new BuildingModel({ storeys: 10, buildingWidth: 20, buildingDepth: 20 });
    for (const code of BOQ_TRADE_CODES) {
      const boq = materialsRegistry.generateTradeSpecificBOQ(building, code);
      expect(Array.isArray(boq.lineItems), code).toBe(true);
    }
  });
});
