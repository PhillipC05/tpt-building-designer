/**
 * Region catalogue: one place for everything that depends on the country.
 *
 * A profile is resolved in layers, each overriding the one before:
 *   generic baseline, then code family, then country, then user overrides.
 *
 * A profile is a set of named groups. Each group is { value, status, source } (see provenance.js), so
 * the status travels with the data. Groups merge key by key; arrays and scalars are replaced. A resolved
 * group also has `origin`: the layer that last set it ('generic', 'family', 'country' or 'user'). A group
 * with origin 'generic' is a placeholder, not data for that region.
 */
import GENERIC from './generic.js';
import FAMILIES from './families/index.js';
import COUNTRIES from './countries/index.js';
import { STATUSES } from './provenance.js';

export const GROUPS = Object.freeze(['standards', 'standardSources', 'valueSources', 'loads', 'hazardDefaults', 'traits', 'pricingFactor', 'compliance', 'siteDefaults']);
/** Groups whose values can carry a per-value source map: "group.field" -> URL or null. */
const SOURCED_GROUPS = ['loads', 'hazardDefaults', 'pricingFactor', 'standards'];
/** Groups a user may override. */
export const EDITABLE_GROUPS = Object.freeze(['standards', 'loads', 'hazardDefaults', 'pricingFactor']);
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
    if (group === 'valueSources') {
      if (!isPlainObject(g.value)) errors.push('valueSources.value must be an object of "group.field" to URL or null');
      else {
        for (const [path, url] of Object.entries(g.value)) {
          const [g2, field] = path.split('.');
          if (!SOURCED_GROUPS.includes(g2) || !field) errors.push(`valueSources.${path}: use one of ${SOURCED_GROUPS.join(', ')} with a field name`);
          if (!(url === null || (typeof url === 'string' && /^https:\/\//.test(url)))) errors.push(`valueSources.${path} must be an https URL or null`);
        }
      }
      continue;
    }
    if (group === 'standardSources') {
      if (!isPlainObject(g.value)) errors.push('standardSources.value must be an object of name to URL or null');
      else {
        const names = profile.standards?.value ?? {};
        for (const [kind, url] of Object.entries(g.value)) {
          if (!(url === null || (typeof url === 'string' && /^https?:\/\//.test(url)))) errors.push(`standardSources.${kind} must be an https URL or null`);
          if (profile.standards && !(kind in names)) errors.push(`standardSources.${kind} has no matching standard`);
        }
      }
      continue;
    }
    if (g.status === 'cited' && !(typeof g.source === 'string' && /^https?:\/\//.test(g.source))) {
      errors.push(`${group} is cited but has no source URL`);
    }
  }
  const names = profile.standards?.value;
  if (isPlainObject(names)) {
    for (const [kind, name] of Object.entries(names)) {
      if (typeof name !== 'string' || name.trim() === '') errors.push(`standards.${kind} must be a non-empty string`);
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
  /** Every selectable code: the countries and the generic baseline. */
  const allCodes = () => [generic.code, ...codes()];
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
    const layers = [['generic', generic]];
    if (family) layers.push(['family', family]);
    if (country !== generic) layers.push(['country', country]);
    if (Object.keys(overrides).length) layers.push(['user', overrides]);
    const out = { code: country.code, name: country.name, continent: country.continent ?? null, family: country.family ?? null };
    for (const group of GROUPS) {
      for (const [origin, layer] of layers) {
        const g = layer[group];
        if (g === undefined) continue;
        const value = structuredClone(g.value);
        out[group] = out[group] === undefined
          ? { value, status: g.status, source: g.source ?? null, origin }
          : { value: mergeValue(out[group].value, value), status: g.status, source: g.source ?? null, origin };
      }
    }
    return out;
  }

  /** { code: factor } for every region, for pricing. */
  function pricingFactors(overridesByCode = {}) {
    const out = {};
    for (const code of allCodes()) {
      const p = resolve(code, overridesByCode[code]);
      if (p.pricingFactor) out[code] = p.pricingFactor.value;
    }
    return out;
  }

  /**
   * The standards entry for a region in the shape StandardsRegistry uses, or null if there is nothing to
   * build it from. `basis` is 'generic' when any of standards, loads or hazard defaults is still the
   * generic placeholder, and 'region' when the region (or the user) supplied all three.
   */
  function standardsEntry(code, overrides = {}) {
    const p = resolve(code, overrides);
    if (!p.standards || !p.loads || !p.hazardDefaults) return null;
    const origins = { standards: p.standards.origin, loads: p.loads.origin, hazardDefaults: p.hazardDefaults.origin };
    return {
      name: p.name,
      standards: p.standards.value,
      windLoadFactor: p.hazardDefaults.value.wind,
      seismicZoneFactor: p.hazardDefaults.value.seismic,
      liveLoad: p.loads.value.live,
      snowLoad: p.loads.value.snow,
      temperatureRange: p.loads.value.temperatureRange,
      ...(p.traits?.value.developingMarket !== undefined ? { developingMarket: p.traits.value.developingMarket } : {}),
      basis: Object.values(origins).includes('generic') ? 'generic' : 'region',
      origins,
    };
  }

  /** The standards table: every region that has, or inherits, standards, loads and hazard defaults. */
  function standardsTable() {
    const out = {};
    for (const code of allCodes()) {
      const entry = standardsEntry(code);
      if (entry) out[code] = entry;
    }
    return out;
  }

  /**
   * Problems with a set of user overrides for a region, as messages. Overrides may only set editable groups,
   * and the merged profile must still be valid.
   */
  function validateOverrides(code, overrides) {
    if (!has(code)) return [`Unknown region code: ${code}`];
    if (!isPlainObject(overrides)) return ['overrides must be an object'];
    const errors = [];
    for (const [group, g] of Object.entries(overrides)) {
      if (!EDITABLE_GROUPS.includes(group)) { errors.push(`${group} cannot be overridden`); continue; }
      if (!isPlainObject(g) || !('value' in g)) errors.push(`${group} override must be { value }`);
    }
    if (errors.length) return errors;
    return validateProfile(resolve(code, overrides));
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

  return { has, codes, allCodes, list, resolve, pricingFactors, standardsEntry, standardsTable, complianceTable, validateOverrides };
}

const shipped = createCatalogue();
export const has = shipped.has;
export const codes = shipped.codes;
export const list = shipped.list;
export const resolve = shipped.resolve;
export const allCodes = shipped.allCodes;
export const pricingFactors = shipped.pricingFactors;
export const standardsEntry = shipped.standardsEntry;
export const standardsTable = shipped.standardsTable;
export const complianceTable = shipped.complianceTable;
export const validateOverrides = shipped.validateOverrides;
export default shipped;
