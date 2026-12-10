/**
 * Region catalogue: one place for everything that depends on the country.
 *
 * A profile is resolved in layers, each overriding the one before:
 *   generic baseline, then code family, then country, then user overrides.
 *
 * A profile is a set of named groups. Each group is { value, status, source } (see provenance.js), so
 * the status travels with the data. Groups merge key by key; arrays and scalars are replaced.
 */
import GENERIC from './generic.js';
import FAMILIES from './families/index.js';
import COUNTRIES from './countries/index.js';
import { STATUSES } from './provenance.js';

export const GROUPS = Object.freeze(['standards', 'loads', 'hazardDefaults', 'traits', 'pricingFactor', 'compliance', 'siteDefaults']);
const PROFILE_KEYS = ['code', 'name', 'continent', 'family', ...GROUPS];

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function mergeValue(base, over) {
  if (isPlainObject(base) && isPlainObject(over)) {
    const out = { ...base };
    for (const [k, v] of Object.entries(over)) out[k] = k in base ? mergeValue(base[k], v) : v;
    return out;
  }
  return over;
}

/** Problems with a profile, as a list of messages. Empty means valid. */
export function validateProfile(profile) {
  const errors = [];
  if (!isPlainObject(profile)) return ['profile must be an object'];
  if (typeof profile.code !== 'string' || !/^[A-Z]{2,3}$/.test(profile.code)) errors.push('code must be 2 or 3 capital letters');
  if (typeof profile.name !== 'string' || profile.name.trim() === '') errors.push('name must be a non-empty string');
  if (profile.continent !== null && typeof profile.continent !== 'string') errors.push('continent must be a string or null');
  for (const key of Object.keys(profile)) {
    if (!PROFILE_KEYS.includes(key)) errors.push(`unknown field "${key}"`);
  }
  for (const group of GROUPS) {
    const g = profile[group];
    if (g === undefined) continue;
    if (!isPlainObject(g) || !('value' in g)) { errors.push(`${group} must be { value, status, source }`); continue; }
    if (!STATUSES.includes(g.status)) errors.push(`${group}.status must be one of ${STATUSES.join(', ')}`);
    if (g.status === 'cited' && !(typeof g.source === 'string' && /^https?:\/\//.test(g.source))) {
      errors.push(`${group} is cited but has no source URL`);
    }
  }
  const price = profile.pricingFactor?.value;
  if (price !== undefined && !(typeof price === 'number' && price > 0)) errors.push('pricingFactor must be a positive number');
  const loads = profile.loads?.value;
  if (loads) {
    if (!(typeof loads.live === 'number' && loads.live > 0)) errors.push('loads.live must be a positive number');
    if (!(typeof loads.snow === 'number' && loads.snow >= 0)) errors.push('loads.snow must be zero or more');
    const t = loads.temperatureRange;
    if (!(Array.isArray(t) && t.length === 2 && t.every(Number.isFinite) && t[0] < t[1])) errors.push('loads.temperatureRange must be [min, max]');
  }
  const hazard = profile.hazardDefaults?.value;
  if (hazard) {
    if (!(typeof hazard.wind === 'number' && hazard.wind > 0)) errors.push('hazardDefaults.wind must be a positive number');
    // Zero is valid: a region can have no design seismic hazard (Singapore is seeded as 0)
    if (!(typeof hazard.seismic === 'number' && hazard.seismic >= 0)) errors.push('hazardDefaults.seismic must be zero or more');
  }
  return errors;
}

/** A catalogue over the given data. The default export below uses the shipped data. */
export function createCatalogue({ generic = GENERIC, families = FAMILIES, countries = COUNTRIES } = {}) {
  const byCode = new Map(countries.map(c => [c.code, c]));

  const has = (code) => byCode.has(code) || code === generic.code;
  const codes = () => countries.map(c => c.code);
  const list = () => countries.map(({ code, name, continent }) => ({ code, name, continent }));

  /**
   * The profile for a region code, merged through its layers. `overrides` is a partial profile of groups
   * (for example { loads: user({ live: 4 }) }) applied last. The catalogue data is never modified.
   */
  function resolve(code, overrides = {}) {
    const country = byCode.get(code) ?? (code === generic.code ? generic : null);
    if (!country) throw new Error(`Unknown region code: ${code}`);
    let family = null;
    if (country.family) {
      family = families[country.family];
      if (!family) throw new Error(`Region ${code} names unknown family "${country.family}"`);
    }
    const layers = [generic, family, country, overrides].filter(Boolean);
    const out = { code: country.code, name: country.name, continent: country.continent ?? null, family: country.family ?? null };
    for (const group of GROUPS) {
      for (const layer of layers) {
        const g = layer[group];
        if (g === undefined) continue;
        const value = structuredClone(g.value);
        out[group] = out[group] === undefined
          ? { value, status: g.status, source: g.source ?? null }
          : { value: mergeValue(out[group].value, value), status: g.status, source: g.source ?? null };
      }
    }
    return out;
  }

  /** { code: factor } for every region, for pricing. */
  function pricingFactors() {
    const out = {};
    for (const code of codes()) {
      const p = resolve(code);
      if (p.pricingFactor) out[code] = p.pricingFactor.value;
    }
    return out;
  }

  /** The standards table: only regions that have standards, loads and hazard defaults. */
  function standardsTable() {
    const out = {};
    for (const code of codes()) {
      const p = resolve(code);
      if (!p.standards || !p.loads || !p.hazardDefaults) continue;
      out[code] = {
        name: p.name,
        standards: p.standards.value,
        windLoadFactor: p.hazardDefaults.value.wind,
        seismicZoneFactor: p.hazardDefaults.value.seismic,
        liveLoad: p.loads.value.live,
        snowLoad: p.loads.value.snow,
        temperatureRange: p.loads.value.temperatureRange,
        ...(p.traits?.value.developingMarket !== undefined ? { developingMarket: p.traits.value.developingMarket } : {}),
      };
    }
    return out;
  }

  /** Compliance requirements by region, for regions that have them. */
  function complianceTable() {
    const out = {};
    for (const code of codes()) {
      const p = resolve(code);
      if (!p.compliance) continue;
      const { codes: standardCodes, requirements, states } = p.compliance.value;
      out[code] = { name: p.name, codes: standardCodes, requirements, states };
    }
    return out;
  }

  return { has, codes, list, resolve, pricingFactors, standardsTable, complianceTable };
}

const shipped = createCatalogue();
export const has = shipped.has;
export const codes = shipped.codes;
export const list = shipped.list;
export const resolve = shipped.resolve;
export const pricingFactors = shipped.pricingFactors;
export const standardsTable = shipped.standardsTable;
export const complianceTable = shipped.complianceTable;
export default shipped;
