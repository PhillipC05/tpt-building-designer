/**
 * Region profiles that users edit, save and share. A file holds only the groups the user changed, on top of
 * a catalogue region:
 *
 *   { "format": "tpt-region-profile", "version": 1, "code": "JP", "name": "Japan",
 *     "overrides": { "loads": { "value": { "live": 3.5 } } } }
 */
import { has, resolve, validateOverrides, EDITABLE_GROUPS } from './index.js';
import { user } from './provenance.js';

export const PROFILE_FORMAT = 'tpt-region-profile';
export const PROFILE_VERSION = 1;

export class RegionProfileError extends Error {}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Overrides reduced to editable groups with status "user". Throws RegionProfileError if invalid. */
export function normaliseOverrides(code, raw) {
  if (!has(code)) throw new RegionProfileError(`unknown region code: ${code}`);
  if (!isPlainObject(raw)) throw new RegionProfileError('overrides must be an object');
  const out = {};
  for (const [group, g] of Object.entries(raw)) {
    if (!EDITABLE_GROUPS.includes(group)) throw new RegionProfileError(`${group} cannot be edited`);
    if (!isPlainObject(g) || !('value' in g)) throw new RegionProfileError(`${group} must be { value }`);
    out[group] = user(g.value);
  }
  const errors = validateOverrides(code, out);
  if (errors.length) throw new RegionProfileError(errors.join('; '));
  return out;
}

export function exportProfile(code, overrides) {
  return {
    format: PROFILE_FORMAT,
    version: PROFILE_VERSION,
    code,
    name: resolve(code).name,
    overrides: Object.fromEntries(Object.entries(overrides).map(([group, g]) => [group, { value: g.value }])),
  };
}

/** Parse and validate a profile file (object or JSON text). Returns { code, overrides }. */
export function parseProfile(input) {
  let json = input;
  if (typeof input === 'string') {
    try { json = JSON.parse(input); } catch { throw new RegionProfileError('file is not valid JSON'); }
  }
  if (!isPlainObject(json) || json.format !== PROFILE_FORMAT) throw new RegionProfileError('not a TPT region profile file');
  if (json.version !== PROFILE_VERSION) throw new RegionProfileError(`unsupported profile version: ${json.version}`);
  return { code: json.code, overrides: normaliseOverrides(json.code, json.overrides) };
}
