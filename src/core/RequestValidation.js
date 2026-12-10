/**
 * Request validation helpers for the REST API.
 *
 * Each helper throws ValidationError when a client value is wrong; server.js maps
 * that to HTTP 400 with a message that names the field. Helpers return the value
 * (or undefined for an absent optional field) so routes can use them inline.
 */

import { allCodes as regionCodes } from '../regions/index.js';

export class ValidationError extends Error {}

// Region codes: every region in the catalogue (src/regions) plus GEN, the generic baseline.
export const REGION_CODES = regionCodes();

// Trade codes accepted by /generate-trade-report (MaterialsRegistry.generateTradeSpecificBOQ)
export const BOQ_TRADE_CODES = [
  'STRUCTURAL', 'STEEL', 'FACADE', 'MECHANICAL', 'ELECTRICAL', 'PLUMBING', 'FIRE',
  'LIFTS', 'FINISHES', 'GROUNDWORKS', 'ROOFING', 'SITEESTABLISHMENT', 'SITEWORKS', 'COMMISSIONING',
  'PROFESSIONALSERVICES',
];

// Trade codes accepted by /generate-trade-work-pack (TradePackGenerator.defineTradeScopes)
export const TRADE_PACK_CODES = [
  'GROUNDWORKS', 'STRUCTURAL', 'STEEL', 'FACADE', 'MECHANICAL', 'ELECTRICAL', 'PLUMBING', 'FINISHES',
];

// CarbonBudgetMonitor.PRESETS keys
export const BUDGET_PRESETS = ['NZ_PATHWAY', 'GREEN_STAR_6', 'LEED_PLATINUM', 'NET_ZERO'];

const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Body or sub-object must be a JSON object. An absent value becomes {}. */
export function optionalObject(value, name) {
  if (value === undefined || value === null) return {};
  if (!isPlainObject(value)) throw new ValidationError(`${name} must be an object`);
  return value;
}

/** Value must be one of `allowed`. Absent is an error when required. */
export function oneOf(value, name, allowed, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new ValidationError(`${name} is required (one of: ${allowed.join(', ')})`);
    return undefined;
  }
  if (!allowed.includes(value)) {
    throw new ValidationError(`${name} "${value}" is not recognised (use one of: ${allowed.join(', ')})`);
  }
  return value;
}

/** Number within [min, max]; optionally an integer. Absent returns undefined. */
export function optionalNumber(value, name, { min = -Infinity, max = Infinity, integer = false } = {}) {
  if (value === undefined || value === null) return undefined;
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new ValidationError(`${name} must be a number`);
  if (integer && !Number.isInteger(n)) throw new ValidationError(`${name} must be a whole number`);
  if (n < min || n > max) throw new ValidationError(`${name} must be between ${min} and ${max}`);
  return n;
}
