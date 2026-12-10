import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { REGION_CODES } from '../src/core/RequestValidation.js';
import { exportProfile, parseProfile, RegionProfileError } from '../src/regions/userProfile.js';
import catalogue, { createCatalogue, validateProfile, GROUPS } from '../src/regions/index.js';
import COUNTRIES from '../src/regions/countries/index.js';
import { presetsFor, HAZARD_PRESETS } from '../src/regions/hazardPresets.js';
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

  it('lets the server accept every region the catalogue has, and the generic baseline', () => {
    expect(REGION_CODES).toEqual(catalogue.allCodes());
    expect(REGION_CODES).toContain('GEN');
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

describe('generic baseline and where values come from', () => {
  it('records which layer set each group', () => {
    expect(catalogue.resolve('NZ').standards.origin).toBe('country');
    // Japan has its own standard names, but its loads and hazard values are still the generic placeholders
    expect(catalogue.resolve('JP').standards.origin).toBe('country');
    expect(catalogue.resolve('JP').loads.origin).toBe('generic');
    expect(catalogue.resolve('GEN').standards.origin).toBe('generic');
    expect(catalogue.resolve('NZ', { loads: user({ live: 4 }) }).loads.origin).toBe('user');
  });

  it('lets a region with no data of its own run on the generic placeholders, and says so', () => {
    const table = standardsRegistry.standards;
    expect(table.JP.basis).toBe('generic');
    expect(table.GEN.basis).toBe('generic');
    expect(table.NZ.basis).toBe('region');
    expect(table.JP.windLoadFactor).toBe(table.GEN.windLoadFactor);
    expect(table.JP.name).toBe('Japan');
  });

  it('keeps the values the original regions had before the catalogue', () => {
    const nz = standardsRegistry.standards.NZ;
    expect([nz.liveLoad, nz.snowLoad, nz.windLoadFactor, nz.seismicZoneFactor]).toEqual([3.5, 0.6, 1.2, 0.4]);
    const au = standardsRegistry.standards.AU;
    expect([au.windLoadFactor, au.seismicZoneFactor, au.standards.structural]).toEqual([1.0, 0.12, 'AS 3600:2018']);
  });

  it('gives a source URL, or null, for every standard name', () => {
    let cited = 0;
    for (const code of catalogue.codes()) {
      const p = catalogue.resolve(code);
      if (!p.standardSources) continue;
      for (const [kind, url] of Object.entries(p.standardSources.value)) {
        expect(kind in p.standards.value, `${code}.${kind}`).toBe(true);
        if (url !== null) { expect(url, `${code}.${kind}`).toMatch(/^https:\/\//); cited++; }
      }
    }
    expect(cited).toBeGreaterThan(30);
  });

  it('sources the US office live load and the NZ seismic value, with the page each comes from', () => {
    const us = catalogue.resolve('US');
    expect(us.loads.value.live).toBe(2.4);
    expect(us.valueSources.value['loads.live']).toMatch(/^https:\/\/www\.iccsafe\.org/);
    const nz = catalogue.resolve('NZ');
    expect(nz.hazardDefaults.value.seismic).toBe(0.4);
    expect(nz.valueSources.value['hazardDefaults.seismic']).toMatch(/z-values-seismic-risk$/);
  });

  it('rejects value sources for fields that cannot carry one, and non-https URLs', () => {
    const base = { code: 'XA', name: 'Alpha', continent: 'Asia', family: null };
    expect(validateProfile({ ...base, valueSources: { value: { 'compliance.x': null }, status: 'cited', source: null } }).join()).toMatch(/use one of/);
    expect(validateProfile({ ...base, valueSources: { value: { 'loads.live': 'http://insecure.example' }, status: 'cited', source: null } }).join()).toMatch(/https URL or null/);
    expect(validateProfile({ ...base, valueSources: { value: { 'loads.live': 'https://ok.example' }, status: 'cited', source: null } })).toEqual([]);
  });

  it('sets every loads field and every hazard field when a country sets any of them', () => {
    for (const c of COUNTRIES) {
      if (c.loads) expect(Object.keys(c.loads.value).sort(), `${c.code} loads`).toEqual(['live', 'snow', 'temperatureRange']);
      if (c.hazardDefaults) expect(Object.keys(c.hazardDefaults.value).sort(), `${c.code} hazard`).toEqual(['seismic', 'wind']);
    }
  });

  it('lists a value source for every loads and hazard field a country sets, sourced or null', () => {
    const fields = ['loads.live', 'loads.snow', 'loads.temperatureRange', 'hazardDefaults.wind', 'hazardDefaults.seismic'];
    for (const c of COUNTRIES) {
      if (!c.loads && !c.hazardDefaults) continue;
      expect(c.valueSources, `${c.code} needs valueSources`).toBeDefined();
      expect(Object.keys(c.valueSources.value).sort(), c.code).toEqual([...fields].sort());
    }
  });

  it('gives each NZ hazard preset a source and a Z factor the page states', () => {
    const presets = presetsFor('NZ');
    expect(presets.map(p => p.seismic)).toEqual([0.13, 0.4]);
    for (const pr of presets) expect(pr.source).toMatch(/^https:\/\/www\.building\.govt\.nz/);
    expect(presetsFor('US')).toEqual([]);
    expect(Object.keys(HAZARD_PRESETS)).toEqual(['NZ']);
  });

  it('corrects the standards that the sources show are superseded', () => {
    expect(catalogue.resolve('SG').standards.value.structural).not.toMatch(/CP 65/);
    expect(catalogue.resolve('UK').standards.value.structural).not.toMatch(/BS 8110/);
    expect(catalogue.resolve('ID').standards.value.seismic).toBe('SNI 1726:2019');
    expect(catalogue.resolve('CN').standards.value.structural).toBe('GB 50010-2015');
  });

  it('knows every region the building presets use', () => {
    const html = readFileSync('public/index.html', 'utf8');
    const presetRegions = [...html.matchAll(/typicalFloorHeight: [\d.]+, coreRatio: [\d.]+, region: '([A-Z]+)'/g)].map(m => m[1]);
    expect(presetRegions.length).toBeGreaterThan(5);
    for (const code of presetRegions) expect(catalogue.has(code), code).toBe(true);
  });
});

describe('user overrides in the registries', () => {
  it('changes the standards entry for a region and goes back when cleared', () => {
    const before = standardsRegistry.standards.JP.seismicZoneFactor;
    try {
      standardsRegistry.applyOverrides('JP', { hazardDefaults: user({ seismic: 0.33 }) });
      expect(standardsRegistry.standards.JP.seismicZoneFactor).toBe(0.33);
      expect(standardsRegistry.standards.JP.windLoadFactor).toBe(standardsRegistry.standards.GEN.windLoadFactor);
      expect(standardsRegistry.standards.JP.origins.hazardDefaults).toBe('user');
    } finally {
      standardsRegistry.applyOverrides('JP', {});
    }
    expect(standardsRegistry.standards.JP.seismicZoneFactor).toBe(before);
  });

  it('rejects an override for an unknown region', () => {
    expect(() => standardsRegistry.applyOverrides('ZZ', {})).toThrow(/Unknown region code/);
  });

  it('lets a user pricing factor replace the region factor until cleared', () => {
    const reg = materialsRegistry;
    const previous = reg.pricingRegion;
    try {
      reg.setRegion('AU');
      expect(reg.getRegionFactor()).toBe(1.12);
      reg.pricingFactorOverride = 2;
      expect(reg.getRegionFactor()).toBe(2);
    } finally {
      reg.pricingFactorOverride = null;
      reg.setRegion(previous);
    }
    expect(reg.getRegionFactor()).toBe(reg.regionPricingFactors[previous]);
  });

  it('prices the generic baseline at the reference level', () => {
    expect(materialsRegistry.regionPricingFactors.GEN).toBe(1);
  });
});

describe('region profile files', () => {
  it('round-trips the changes a user made', () => {
    const overrides = { loads: user({ live: 4.5 }), hazardDefaults: user({ seismic: 0.2 }) };
    const file = exportProfile('JP', overrides);
    expect(file).toMatchObject({ format: 'tpt-region-profile', version: 1, code: 'JP', name: 'Japan' });
    const back = parseProfile(JSON.stringify(file));
    expect(back.code).toBe('JP');
    expect(back.overrides.loads).toEqual({ value: { live: 4.5 }, status: 'user', source: null });
    expect(catalogue.resolve('JP', back.overrides).loads.value).toEqual({ live: 4.5, snow: 0, temperatureRange: [0, 35] });
  });

  const base = { format: 'tpt-region-profile', version: 1, code: 'JP', overrides: {} };
  it('rejects text that is not a profile', () => {
    expect(() => parseProfile('not json')).toThrow(/not valid JSON/);
    expect(() => parseProfile({ ...base, format: 'other' })).toThrow(/not a TPT region profile/);
    expect(() => parseProfile({ ...base, version: 2 })).toThrow(/unsupported profile version/);
  });
  it('rejects an unknown region and groups that cannot be edited', () => {
    expect(() => parseProfile({ ...base, code: 'ZZ' })).toThrow(RegionProfileError);
    expect(() => parseProfile({ ...base, overrides: { compliance: { value: {} } } })).toThrow(/cannot be edited/);
  });
  it('rejects values that make the profile invalid', () => {
    expect(() => parseProfile({ ...base, overrides: { loads: { value: { live: -1 } } } })).toThrow(/loads.live/);
    expect(() => parseProfile({ ...base, overrides: { pricingFactor: { value: 0 } } })).toThrow(/pricingFactor/);
  });
});
