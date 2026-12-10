import { describe, it, expect } from 'vitest';
import SiteDataImporter, { SiteDataError, footprintFit, defaultAssumptionsFor } from '../src/modules/SiteDataImporter.js';
import { BuildingModel } from '../src/core/BuildingModel.js';
import standardsRegistry from '../src/core/StandardsRegistry.js';

const SITE = { lat: -36.85, lng: 174.76 };

// Rectangle of the given size in metres, centred on the site (GeoJSON [lng, lat] order).
function rectangle(widthM, depthM, centre = SITE) {
  const dLat = depthM / 2 / 110540;
  const dLng = widthM / 2 / (111320 * Math.cos((centre.lat * Math.PI) / 180));
  const { lat, lng } = centre;
  return {
    type: 'Polygon',
    coordinates: [[
      [lng - dLng, lat - dLat], [lng + dLng, lat - dLat],
      [lng + dLng, lat + dLat], [lng - dLng, lat + dLat], [lng - dLng, lat - dLat],
    ]],
  };
}

const collection = (features) => ({ type: 'FeatureCollection', features });
const parcel = (widthM, depthM, setbacks = { frontSetbackM: 5, sideSetbackM: 5, rearSetbackM: 5 }) =>
  ({ type: 'Feature', properties: { kind: 'parcel', ...setbacks }, geometry: rectangle(widthM, depthM) });
const heightLimit = (maxHeightM, widthM = 400, depthM = 400) =>
  ({ type: 'Feature', properties: { kind: 'height_limit', maxHeightM }, geometry: rectangle(widthM, depthM) });

function buildingWith(storeys, width = 42, depth = 42) {
  return new BuildingModel({ storeys, buildingWidth: width, buildingDepth: depth, typicalFloorHeight: 3.6 });
}

describe('loading site data', () => {
  it('counts features by kind', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    const s = imp.load(collection([heightLimit(60), parcel(100, 100), {
      type: 'Feature', properties: { kind: 'hazard', seismicZoneFactor: 0.13 }, geometry: rectangle(400, 400),
    }]), 'test.geojson');
    expect(s).toEqual({ source: 'test.geojson', heightLimits: 1, parcels: 1, hazardZones: 1 });
  });

  it('accepts a JSON string', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    expect(imp.load(JSON.stringify(collection([heightLimit(60)]))).heightLimits).toBe(1);
  });

  it.each([
    ['not JSON', 'nope{'],
    ['not a collection', { type: 'Feature' }],
    ['unknown kind', collection([{ type: 'Feature', properties: { kind: 'road' }, geometry: rectangle(10, 10) }])],
    ['point geometry', collection([{ type: 'Feature', properties: { kind: 'height_limit', maxHeightM: 30 }, geometry: { type: 'Point', coordinates: [174, -36] } }])],
    ['zero height limit', collection([heightLimit(0)])],
    ['negative setback', collection([parcel(50, 50, { frontSetbackM: -1, sideSetbackM: 5, rearSetbackM: 5 })])],
    ['seismic factor out of range', collection([{ type: 'Feature', properties: { kind: 'hazard', seismicZoneFactor: 1.5 }, geometry: rectangle(10, 10) }])],
    ['hazard with no factor', collection([{ type: 'Feature', properties: { kind: 'hazard' }, geometry: rectangle(10, 10) }])],
  ])('rejects %s', (_, input) => {
    const imp = new SiteDataImporter(buildingWith(20));
    expect(() => imp.load(input)).toThrow(SiteDataError);
  });

  it('keeps the previous data when a new file is invalid', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.load(collection([heightLimit(60)]));
    expect(() => imp.load(collection([heightLimit(-5)]))).toThrow(SiteDataError);
    expect(imp.summary().heightLimits).toBe(1);
  });
});

describe('lookup at a location', () => {
  it('finds the height limit and parcel that contain the site', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.load(collection([heightLimit(60), parcel(100, 100)]));
    const found = imp.lookup(SITE.lat, SITE.lng);
    expect(found.heightLimitM).toBe(60);
    expect(found.setbacks).toEqual({ front: 5, side: 5, rear: 5 });
    expect(found.parcelSize.width).toBeCloseTo(100, 0);
    expect(found.parcelSize.depth).toBeCloseTo(100, 0);
  });

  it('falls back to the built-in assumptions well away from any polygon', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.load(collection([parcel(100, 100)]));
    const found = imp.lookup(SITE.lat + 1, SITE.lng + 1);
    expect(found.heightLimitM).toBeNull();
    expect(found.setbacks).toEqual({ front: 8, side: 5, rear: 6 });
    expect(found.sources).toEqual({ heightLimit: null, setbacks: 'assumed', parcelSize: null });
  });

  it('file values override the assumptions where the file covers the site', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.load(collection([parcel(100, 100, { frontSetbackM: 3, sideSetbackM: 3, rearSetbackM: 3 })]));
    const found = imp.lookup(SITE.lat, SITE.lng);
    expect(found.setbacks).toEqual({ front: 3, side: 3, rear: 3 });
    expect(found.sources.setbacks).toBe('file');
  });

  it('uses the most restrictive height limit where several overlap', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.load(collection([heightLimit(120), heightLimit(45)]));
    expect(imp.lookup(SITE.lat, SITE.lng).heightLimitM).toBe(45);
  });
});

describe('massing check', () => {
  it('flags a building taller than the height limit', () => {
    const imp = new SiteDataImporter(buildingWith(30)); // about 108 m
    imp.load(collection([heightLimit(60)]));
    imp.setSite(SITE.lat, SITE.lng);
    const result = imp.checkMassing();
    expect(result.status).toBe('breach');
    expect(result.issues.join(' ')).toMatch(/exceeds the 60 m limit/);
  });

  it('flags a footprint wider than the parcel allows after side setbacks', () => {
    const imp = new SiteDataImporter(buildingWith(20, 42, 20)); // 42 m wide
    imp.load(collection([parcel(40, 60, { frontSetbackM: 5, sideSetbackM: 5, rearSetbackM: 5 })]));
    imp.setSite(SITE.lat, SITE.lng);
    const result = imp.checkMassing();
    expect(result.status).toBe('breach');
    expect(result.issues.join(' ')).toMatch(/does not fit inside the parcel/);
  });

  it('reports compliant when the building fits the limit and the parcel', () => {
    const imp = new SiteDataImporter(buildingWith(20, 42, 42)); // about 72 m
    imp.load(collection([heightLimit(200), parcel(120, 120)]));
    imp.setSite(SITE.lat, SITE.lng);
    expect(imp.checkMassing()).toMatchObject({ status: 'compliant', issues: [] });
  });

  it('uses the assumptions when no file covers the site, and says so', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.load(collection([parcel(100, 100)]));
    imp.setSite(SITE.lat + 1, SITE.lng + 1);
    const result = imp.checkMassing();
    expect(result.status).toBe('compliant');
    expect(result.assumed).toEqual(['setbacks']);
    expect(result.notes.join(' ')).toMatch(/parcel size is unknown/);
  });

  it('does not flag a tall building when no height limit is set', () => {
    const imp = new SiteDataImporter(buildingWith(60));
    imp.setSite(SITE.lat, SITE.lng);
    expect(imp.checkMassing().issues).toEqual([]);
  });

  it('applies an assumed height limit where no file covers the site', () => {
    const imp = new SiteDataImporter(buildingWith(30)); // about 108 m
    imp.setAssumptions({ heightLimitM: 60 });
    imp.setSite(SITE.lat, SITE.lng);
    const result = imp.checkMassing();
    expect(result.status).toBe('breach');
    expect(result.issues.join(' ')).toMatch(/assumed limit/);
    expect(result.assumed).toContain('height limit');
  });

  it('checks the footprint against an assumed parcel size', () => {
    const imp = new SiteDataImporter(buildingWith(20, 42, 20));
    imp.setAssumptions({ parcelWidthM: 40, parcelDepthM: 60 });
    imp.setSite(SITE.lat, SITE.lng);
    const result = imp.checkMassing();
    expect(result.status).toBe('breach');
    expect(result.assumed).toContain('parcel size');
    expect(result.notes.join(' ')).not.toMatch(/parcel size is unknown/);
  });

  it('requires a site location', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.load(collection([heightLimit(60)]));
    expect(() => imp.checkMassing()).toThrow(/set a site location/);
  });
});

describe('assumptions', () => {
  it('starts with the built-in defaults', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    expect(imp.assumptions).toEqual({ heightLimitM: null, setbacks: { front: 8, side: 5, rear: 6 }, parcelWidthM: null, parcelDepthM: null });
  });

  it('accepts partial updates, including a single setback', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.setAssumptions({ setbacks: { side: 2 } });
    expect(imp.assumptions.setbacks).toEqual({ front: 8, side: 2, rear: 6 });
  });

  it('rejects invalid values and keeps the previous ones', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    expect(() => imp.setAssumptions({ heightLimitM: 0 })).toThrow(SiteDataError);
    expect(() => imp.setAssumptions({ setbacks: { front: -1 } })).toThrow(SiteDataError);
    expect(() => imp.setAssumptions({ parcelWidthM: 'wide' })).toThrow(SiteDataError);
    expect(imp.assumptions.heightLimitM).toBeNull();
    expect(imp.assumptions.setbacks.front).toBe(8);
  });

  it('allows clearing the height limit and parcel size', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.setAssumptions({ heightLimitM: 50, parcelWidthM: 30, parcelDepthM: 30 });
    imp.setAssumptions({ heightLimitM: null, parcelWidthM: null, parcelDepthM: null });
    expect(imp.assumptions.heightLimitM).toBeNull();
    expect(imp.assumptions.parcelWidthM).toBeNull();
  });
});

describe('hazard factors', () => {
  it('returns the site factors the data provides', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.load(collection([{
      type: 'Feature', properties: { kind: 'hazard', seismicZoneFactor: 0.13, windLoadFactor: 1.2 },
      geometry: rectangle(400, 400),
    }]));
    imp.setSite(SITE.lat, SITE.lng);
    expect(imp.currentFactors()).toEqual({ seismicZoneFactor: 0.13, windLoadFactor: 1.2 });
  });

  it('returns nothing when no site is set or no hazard zone covers it', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    expect(imp.currentFactors()).toEqual({});
    imp.load(collection([{
      type: 'Feature', properties: { kind: 'hazard', seismicZoneFactor: 0.13 },
      geometry: rectangle(10, 10, { lat: SITE.lat + 1, lng: SITE.lng + 1 }),
    }]));
    imp.setSite(SITE.lat, SITE.lng);
    expect(imp.currentFactors()).toEqual({});
  });
});

describe('multipolygon features', () => {
  it('accepts a MultiPolygon and matches a point in any of its parts', () => {
    const a = rectangle(20, 20, { lat: SITE.lat, lng: SITE.lng - 0.002 });
    const b = rectangle(20, 20, { lat: SITE.lat, lng: SITE.lng + 0.002 });
    const multi = { type: 'MultiPolygon', coordinates: [a.coordinates, b.coordinates] };
    const imp = new SiteDataImporter(buildingWith(20));
    imp.load(collection([{ type: 'Feature', properties: { kind: 'height_limit', maxHeightM: 40 }, geometry: multi }]));
    expect(imp.lookup(SITE.lat, SITE.lng - 0.002).heightLimitM).toBe(40);
    expect(imp.lookup(SITE.lat, SITE.lng + 0.002).heightLimitM).toBe(40);
    expect(imp.lookup(SITE.lat, SITE.lng).heightLimitM).toBeNull();
  });

  it('rejects a geometry that is neither Polygon nor MultiPolygon', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    expect(() => imp.load(collection([{ type: 'Feature', properties: { kind: 'height_limit', maxHeightM: 40 }, geometry: { type: 'LineString', coordinates: [] } }]))).toThrow(/Polygon or MultiPolygon/);
  });
});

// Polygon from metre offsets relative to the site (east, north), for shapes that are not rectangles.
function polygonFromMetres(points) {
  const mPerDegLng = 111320 * Math.cos((SITE.lat * Math.PI) / 180);
  const ring = points.map(([x, y]) => [SITE.lng + x / mPerDegLng, SITE.lat + y / 110540]);
  ring.push(ring[0]);
  return { type: 'Polygon', coordinates: [ring] };
}

describe('footprint against the real parcel outline', () => {
  it('breaches an L-shaped parcel whose bounding box would fit the building', () => {
    // 60 m square with a 30 m notch cut from the top-right corner
    const L = polygonFromMetres([[0, 0], [60, 0], [60, 30], [30, 30], [30, 60], [0, 60]]);
    const imp = new SiteDataImporter(buildingWith(20, 42, 42));
    imp.load(collection([{ type: 'Feature', properties: { kind: 'parcel', frontSetbackM: 5, sideSetbackM: 5, rearSetbackM: 5 }, geometry: L }]));
    imp.setSite(SITE.lat, SITE.lng);
    const result = imp.checkMassing();
    expect(result.status).toBe('breach');
    expect(result.issues.join(' ')).toMatch(/does not fit inside the parcel/);
    expect(result.notes.join(' ')).toMatch(/frontage is not in the data/);
  });

  it('reports the clearance when the footprint is too close to the boundary', () => {
    // 50 m square: a 42 m footprint leaves 4 m each side, short of the 5 m setback
    const square = polygonFromMetres([[0, 0], [50, 0], [50, 50], [0, 50]]);
    const imp = new SiteDataImporter(buildingWith(20, 42, 42));
    imp.load(collection([{ type: 'Feature', properties: { kind: 'parcel', frontSetbackM: 5, sideSetbackM: 5, rearSetbackM: 5 }, geometry: square }]));
    imp.setSite(SITE.lat, SITE.lng);
    imp.setPlacement({ mode: 'centre' });
    const result = imp.checkMassing();
    expect(result.status).toBe('breach');
    expect(result.issues.join(' ')).toMatch(/comes within 4\.0 m of the parcel boundary; 5 m setback required/);
  });

  it('passes a large square parcel with room to spare', () => {
    const square = polygonFromMetres([[0, 0], [120, 0], [120, 120], [0, 120]]);
    const imp = new SiteDataImporter(buildingWith(20, 42, 42));
    imp.load(collection([{ type: 'Feature', properties: { kind: 'parcel', frontSetbackM: 5, sideSetbackM: 5, rearSetbackM: 5 }, geometry: square }]));
    imp.setSite(SITE.lat, SITE.lng);
    expect(imp.checkMassing().issues).toEqual([]);
  });
});

describe('footprintFit', () => {
  const square = (s) => [[[-s, -s], [s, -s], [s, s], [-s, s], [-s, -s]]];
  it('fits a footprint inside with clearance', () => {
    const r = footprintFit(square(30), 10, 10, 5);
    expect(r.fits).toBe(true);
    expect(r.clearance).toBeCloseTo(20, 0);
  });
  it('reports outside when the footprint crosses the boundary', () => {
    expect(footprintFit(square(10), 15, 5, 0)).toMatchObject({ fits: false, outside: true });
  });
  it('rejects a boundary vertex that falls inside the footprint', () => {
    // a square with a notch vertex pushed into the footprint
    const notched = [[[-30, -30], [30, -30], [30, 30], [0, 0], [-30, 30], [-30, -30]]];
    expect(footprintFit(notched, 10, 10, 0).fits).toBe(false);
  });
});

describe('regions', () => {
  it('uses NZ defaults unless told otherwise', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    expect(imp.region).toBe('NZ');
    expect(imp.getAssumptions().setbacks).toEqual({ front: 8, side: 5, rear: 6 });
  });

  it('starts a region with no defaults empty, so checks report missing data', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.setRegion('AU');
    expect(imp.getAssumptions()).toEqual({ heightLimitM: null, setbacks: null, parcelWidthM: null, parcelDepthM: null });
    imp.setSite(SITE.lat, SITE.lng);
    const result = imp.checkMassing();
    expect(result.status).toBe('compliant');
    expect(result.notes.join(' ')).toMatch(/No setback values for AU/);
  });

  it('keeps setbacks absent for an unknown region rather than inventing them', () => {
    expect(defaultAssumptionsFor('ZZ').setbacks).toBeNull();
    expect(defaultAssumptionsFor('JP')).toEqual({ heightLimitM: null, setbacks: null, parcelWidthM: null, parcelDepthM: null });
  });

  it('lets a site file supply setbacks for a region with no defaults', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.setRegion('AU');
    imp.load(collection([{ type: 'Feature', properties: { kind: 'parcel', frontSetbackM: 3, sideSetbackM: 3, rearSetbackM: 3 }, geometry: rectangle(60, 60) }]));
    imp.setSite(SITE.lat, SITE.lng);
    expect(imp.lookup(SITE.lat, SITE.lng).sources.setbacks).toBe('file');
  });

  it('accepts entering setbacks for a region with none, all three together', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.setRegion('AU');
    expect(() => imp.setAssumptions({ setbacks: { front: 4 } })).toThrow(/enter all three/);
    imp.setAssumptions({ setbacks: { front: 4, side: 3, rear: 5 } });
    expect(imp.getAssumptions().setbacks).toEqual({ front: 4, side: 3, rear: 5 });
  });

  it('looks up regional factors for its own region without changing the registry', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    const before = standardsRegistry.currentRegion;
    imp.setRegion('AU');
    expect(imp.regionalFactor('windLoadFactor')).toBe(standardsRegistry.getRegionalFactorFor('AU', 'windLoadFactor'));
    expect(standardsRegistry.currentRegion).toBe(before);
    expect(() => imp.regionalFactor('windLoadFactor')).not.toThrow();
  });

  it('setRegion discards edits made under the previous region', () => {
    const imp = new SiteDataImporter(buildingWith(20));
    imp.setAssumptions({ setbacks: { front: 1, side: 1, rear: 1 } });
    imp.setRegion('NZ');
    expect(imp.getAssumptions().setbacks).toEqual({ front: 8, side: 5, rear: 6 });
  });
});
