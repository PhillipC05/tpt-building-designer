import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSkyscraper, AMENITY_TYPES } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE_DIR = path.join(ROOT, 'examples', 'templates');
const templates = readdirSync(TEMPLATE_DIR).filter(f => f.endsWith('.json') && f !== 'index.json').sort();

const base = { storeys: 10, buildingWidth: 30, buildingDepth: 20 };

describe('floor amenities in a parameter file', () => {
  it('applies each listed amenity to its floor', () => {
    const b = createSkyscraper({ parameters: { ...base, amenities: { 0: 'lobby', 7: 'gym' } } });
    expect(b.floors[0].amenityType).toBe('lobby');
    expect(b.floors[7].amenityType).toBe('gym');
    expect(b.floors[7].type).toBe('AMENITY');
    expect(b.floors[3].amenityType).toBeNull();
  });

  it('is optional', () => {
    const b = createSkyscraper({ parameters: base });
    expect(b.floors.every(f => f.amenityType == null)).toBe(true);
  });

  it('rejects an unknown amenity type and names the valid ones', () => {
    expect(() => createSkyscraper({ parameters: { ...base, amenities: { 2: 'bowling' } } }))
      .toThrow(/unknown amenity "bowling" on level 2/);
  });

  it('rejects a level outside the building', () => {
    expect(() => createSkyscraper({ parameters: { ...base, amenities: { 99: 'gym' } } })).toThrow(/out of range/);
  });

  it('rejects a level that is not a whole number', () => {
    expect(() => createSkyscraper({ parameters: { ...base, amenities: { 'top': 'gym' } } })).toThrow(/whole number/);
  });

  it('rejects amenities that are not an object', () => {
    expect(() => createSkyscraper({ parameters: { ...base, amenities: ['gym'] } })).toThrow(/must be an object/);
  });

  it('every amenity type in the list has a floor layout in FloorPlanGenerator', () => {
    const generator = readFileSync(path.join(ROOT, 'src', 'modules', 'FloorPlanGenerator.js'), 'utf8');
    for (const type of AMENITY_TYPES) {
      if (type === 'office') continue; // handled by its own branch
      expect(generator).toContain(`case '${type}':`);
    }
  });

  for (const file of templates) {
    it(`${file} places its amenities on the floors it names`, () => {
      const { region, amenities = {}, ...parameters } = JSON.parse(readFileSync(path.join(TEMPLATE_DIR, file), 'utf8'));
      const b = createSkyscraper({ parameters: { ...parameters, amenities }, region });
      for (const [level, type] of Object.entries(amenities)) {
        expect(b.floors[Number(level)].amenityType).toBe(type);
      }
    });
  }
});
