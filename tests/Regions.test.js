import { describe, it, expect } from 'vitest';
import { REGION_CODES } from '../src/core/RequestValidation.js';
import catalogue, { createCatalogue, validateProfile, GROUPS } from '../src/regions/index.js';
import { ind, cite, user } from '../src/regions/provenance.js';
import standardsRegistry from '../src/core/StandardsRegistry.js';
import materialsRegistry from '../src/core/MaterialsRegistry.js';
import CodeComplianceChecker from '../src/modules/CodeComplianceChecker.js';

// The 32 regions the GUI offered before its dropdown was built from the catalogue. None may be lost.
const previouslyOffered = ['NZ', 'AU', 'PG', 'FJ', 'US', 'CA', 'MX', 'UK', 'DE', 'FR', 'NL', 'ES', 'IT', 'PL', 'SE', 'JP', 'CN', 'KR', 'SG', 'HK', 'IN', 'MY', 'TH', 'AE', 'SA', 'QA', 'BR', 'AR', 'CL', 'ZA', 'NG', 'KE'];

describe('region catalogue data', () => {
  it('has unique codes and valid profiles', () => {
    const codes = catalogue.codes();
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) {
      expect(validateProfile(catalogue.resolve(code)), code).toEqual([]);
    }
    expect(validateProfile(catalogue.resolve('GEN'))).toEqual([]);
  });

  it('covers every region the GUI used to offer and every code in the older tables', () => {
    const checker = new CodeComplianceChecker({ parameters: {}, totalHeight: 0 });
    const older = new Set([
      ...Object.keys(standardsRegistry.standards),
      ...Object.keys(materialsRegistry.regionPricingFactors),
      ...Object.keys(checker.regionalStandards),
    ]);
    for (const code of [...previouslyOffered, ...older]) expect(catalogue.has(code), code).toBe(true);
  });

  it('lets the server accept every region the catalogue has, including ones with no standards data yet', () => {
    expect(REGION_CODES).toEqual(catalogue.codes());
    for (const code of ['JP', 'CA', 'BR', 'AE']) expect(REGION_CODES).toContain(code);
  });

  it('lists every region with a name and continent', () => {
    for (const r of catalogue.list()) {
      expect(r.name).toBeTruthy();
      expect(r.continent).toBeTruthy();
    }
  });

  it('holds the same values as the older tables it was seeded from', () => {
    const checker = new CodeComplianceChecker({ parameters: {}, totalHeight: 0 });
    for (const [code, s] of Object.entries(standardsRegistry.standards)) {
      const p = catalogue.resolve(code);
      expect(p.standards.value, code).toEqual(s.standards);
      expect(p.loads.value, code).toEqual({ live: s.liveLoad, snow: s.snowLoad, temperatureRange: s.temperatureRange });
      expect(p.hazardDefaults.value, code).toEqual({ wind: s.windLoadFactor, seismic: s.seismicZoneFactor });
      expect(p.traits?.value.developingMarket, code).toBe(s.developingMarket);
    }
    for (const [code, factor] of Object.entries(materialsRegistry.regionPricingFactors)) {
      expect(catalogue.resolve(code).pricingFactor.value, code).toBe(factor);
    }
    for (const [code, c] of Object.entries(checker.regionalStandards)) {
      expect(catalogue.resolve(code).compliance.value, code).toEqual({ codes: c.codes, requirements: c.requirements, states: c.states });
    }
  });

  it('marks every group of the seeded data as indicative, since none is verified yet', () => {
    for (const code of catalogue.codes()) {
      const p = catalogue.resolve(code);
      for (const g of GROUPS) if (p[g]) expect(['indicative', 'cited'], `${code}.${g}`).toContain(p[g].status);
    }
  });
});

describe('layered resolution', () => {
  const generic = { code: 'GEN', name: 'Generic', continent: null, family: null, pricingFactor: ind(1), loads: ind({ live: 2, snow: 0, temperatureRange: [0, 30] }) };
  const families = {
    euro: { standards: cite({ structural: 'EN 1992', wind: 'EN 1991-1-4' }, 'https://example.org/eurocodes'), loads: ind({ live: 3, snow: 0.5, temperatureRange: [-10, 35] }) },
  };
  const countries = [
    { code: 'XA', name: 'Alpha', continent: 'Europe', family: 'euro', standards: ind({ wind: 'XA wind annex' }), pricingFactor: ind(1.2) },
    { code: 'XB', name: 'Beta', continent: 'Asia', family: null },
    { code: 'XC', name: 'Gamma', continent: 'Asia', family: 'missing' },
  ];
  const cat = createCatalogue({ generic, families, countries });

  it('inherits from the family and lets the country override single keys', () => {
    const p = cat.resolve('XA');
    expect(p.standards.value).toEqual({ structural: 'EN 1992', wind: 'XA wind annex' });
    expect(p.loads.value.live).toBe(3);
    expect(p.pricingFactor.value).toBe(1.2);
  });

  it('takes the status and source from the layer that last set the group', () => {
    const p = cat.resolve('XA');
    expect(p.standards.status).toBe('indicative');
    expect(p.standards.source).toBeNull();
    expect(p.loads.status).toBe('indicative');
  });

  it('falls back to the generic baseline when there is no family', () => {
    const p = cat.resolve('XB');
    expect(p.loads.value.live).toBe(2);
    expect(p.standards).toBeUndefined();
  });

  it('applies user overrides last, keeping the other keys, and marks them as user', () => {
    const p = cat.resolve('XA', { loads: user({ live: 4 }) });
    expect(p.loads.value).toEqual({ live: 4, snow: 0.5, temperatureRange: [-10, 35] });
    expect(p.loads.status).toBe('user');
  });

  it('replaces arrays instead of merging them', () => {
    const p = cat.resolve('XA', { loads: user({ temperatureRange: [5, 20] }) });
    expect(p.loads.value.temperatureRange).toEqual([5, 20]);
  });

  it('never changes the catalogue data when resolving', () => {
    const p = cat.resolve('XA', { loads: user({ live: 9 }) });
    p.loads.value.snow = 99;
    expect(cat.resolve('XA').loads.value).toEqual({ live: 3, snow: 0.5, temperatureRange: [-10, 35] });
    expect(families.euro.loads.value.live).toBe(3);
  });

  it('rejects an unknown region and an unknown family', () => {
    expect(() => cat.resolve('ZZ')).toThrow(/Unknown region code/);
    expect(() => cat.resolve('XC')).toThrow(/unknown family/);
  });

  it('resolves the generic baseline by its own code', () => {
    expect(cat.resolve('GEN').name).toBe('Generic');
    expect(cat.has('GEN')).toBe(true);
    expect(cat.codes()).not.toContain('GEN');
  });
});

describe('validateProfile', () => {
  const ok = () => ({ code: 'XA', name: 'Alpha', continent: 'Asia', family: null, pricingFactor: ind(1) });
  it('accepts a minimal profile', () => expect(validateProfile(ok())).toEqual([]));
  it('rejects a bad code, a missing name and unknown fields', () => {
    expect(validateProfile({ ...ok(), code: 'x' })).toContain('code must be 2 or 3 capital letters');
    expect(validateProfile({ ...ok(), name: '' })).toContain('name must be a non-empty string');
    expect(validateProfile({ ...ok(), colour: 'red' })).toContain('unknown field "colour"');
  });
  it('rejects a group without a status, or a cited one without a source', () => {
    expect(validateProfile({ ...ok(), pricingFactor: { value: 1 } }).join()).toMatch(/pricingFactor.status/);
    expect(validateProfile({ ...ok(), pricingFactor: { value: 1, status: 'cited', source: null } }).join()).toMatch(/cited but has no source/);
  });
  it('rejects nonsense numbers', () => {
    expect(validateProfile({ ...ok(), pricingFactor: ind(0) }).join()).toMatch(/pricingFactor must be a positive number/);
    expect(validateProfile({ ...ok(), loads: ind({ live: 3, snow: 0, temperatureRange: [30, 10] }) }).join()).toMatch(/temperatureRange/);
    expect(validateProfile({ ...ok(), hazardDefaults: ind({ wind: 1, seismic: -1 }) }).join()).toMatch(/hazardDefaults.seismic/);
    expect(validateProfile({ ...ok(), hazardDefaults: ind({ wind: 1, seismic: 0 }) })).toEqual([]);
  });
  it('refuses a cited value with no source URL when building one', () => {
    expect(() => cite(1, 'not a url')).toThrow(/source URL/);
  });
});
