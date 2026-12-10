import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import SiteDataImporter from '../src/modules/SiteDataImporter.js';
import { BuildingModel } from '../src/core/BuildingModel.js';

// Real LINZ parcel outlines (Takapuna). Setbacks in this fixture are 5 m test values, not plan values.
const data = JSON.parse(readFileSync('tests/fixtures/linz-parcels-takapuna.geojson', 'utf8'));

function centroidOf(ring) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[i + 1];
    const c = x0 * y1 - x1 * y0;
    a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
  }
  return { lng: cx / (3 * a), lat: cy / (3 * a) };
}

function importerFor(storeys, width, depth) {
  const imp = new SiteDataImporter(new BuildingModel({ storeys, typicalFloorHeight: 3.6, buildingWidth: width, buildingDepth: depth }));
  imp.load(data, 'linz-takapuna');
  return imp;
}

describe('real LINZ parcel outlines', () => {
  it('loads the parcel features', () => {
    expect(importerFor(20, 42, 42).summary().parcels).toBe(20);
  });

  it('breaches a 42 m footprint on a 650 m2 parcel once 5 m setbacks are applied', () => {
    const imp = importerFor(20, 42, 42);
    const lot = imp.features.find(f => f.label === 'Lot 12 DP 7371');
    const c = centroidOf(lot.rings[0]);
    imp.setSite(c.lat, c.lng);
    const result = imp.checkMassing();
    expect(result.status).toBe('breach');
    expect(result.issues.join(' ')).toMatch(/does not fit inside the parcel/);
    expect(result.lookup.sources.setbacks).toBe('file');
  });

  it('breaches a 20 m footprint centred on an irregular parcel whose centroid is 1 m from its edge', () => {
    // Lot 41 is 1,620 m2 but concave: its centroid sits about 1.2 m from the boundary, so a centred
    // footprint cannot keep 5 m clear. This is a limit of centring on the centroid, not a plan breach.
    const imp = importerFor(20, 20, 20);
    const lot = imp.features.find(f => f.label === 'Lot 41 DP 6879');
    const c = centroidOf(lot.rings[0]);
    imp.setSite(c.lat, c.lng);
    const result = imp.checkMassing();
    expect(result.status).toBe('breach');
    expect(result.issues.join(' ')).toMatch(/does not fit inside the parcel/);
  });

  it('says so when a site is outside every parcel in the file', () => {
    const imp = importerFor(20, 42, 42);
    imp.setSite(-36.7, 174.7);
    const result = imp.checkMassing();
    expect(result.notes.join(' ')).toMatch(/No parcel in the site file covers this location/);
    expect(result.assumed).toContain('setbacks');
  });
});
