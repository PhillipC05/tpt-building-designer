import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { heightFromLabel, convertHeightLayer, ATTRIBUTION } from '../tools/site-data/esri-height-to-site-data.mjs';
import SiteDataImporter from '../src/modules/SiteDataImporter.js';
import { BuildingModel } from '../src/core/BuildingModel.js';

const layerInfo = {
  fields: [{ name: 'TYPE', domain: { type: 'codedValue', codedValues: [
    { code: 1, name: '16.5m / 4 storeys' },
    { code: 2, name: '13m*' },
    { code: 3, name: '8 storeys' },
    { code: 4, name: '17.5' },
  ] } }],
};

const square = (lng, lat) => ({ type: 'Polygon', coordinates: [[[lng, lat], [lng + 0.001, lat], [lng + 0.001, lat + 0.001], [lng, lat + 0.001], [lng, lat]]] });

describe('heightFromLabel', () => {
  it.each([
    ['16.5m / 4 storeys', 16.5],
    ['13m', 13],
    ['8.5m', 8.5],
    ['13m*', 13],
    ['8 storeys', null],
    ['17.5', null],
    ['', null],
  ])('reads %j as %s', (label, expected) => {
    expect(heightFromLabel(label)).toBe(expected);
  });
});

describe('convertHeightLayer (synthetic)', () => {
  it('converts metre labels, flags asterisks, and reports skipped codes', () => {
    const features = { type: 'FeatureCollection', features: [
      { type: 'Feature', properties: { TYPE: 1, NAME: 'A' }, geometry: square(174.7, -36.8) },
      { type: 'Feature', properties: { TYPE: 2, NAME: 'B' }, geometry: square(174.71, -36.8) },
      { type: 'Feature', properties: { TYPE: 3, NAME: 'C' }, geometry: square(174.72, -36.8) },
      { type: 'Feature', properties: { TYPE: 4, NAME: 'D' }, geometry: square(174.73, -36.8) },
      { type: 'Feature', properties: { TYPE: 99, NAME: 'E' }, geometry: square(174.74, -36.8) },
    ] };
    const { geojson, report } = convertHeightLayer(features, layerInfo);
    expect(report).toMatchObject({ input: 5, converted: 2 });
    expect(report.needsReview).toEqual([{ place: 'B', label: '13m*' }]);
    expect(report.skipped.map(s => s.place)).toEqual(['C', 'D', 'E']);
    expect(geojson.features.map(f => f.properties.maxHeightM)).toEqual([16.5, 13]);
    expect(geojson.features[1].properties.needsReview).toBe(true);
    expect(geojson.attribution).toBe(ATTRIBUTION);
  });

  it('rejects input that is not a feature collection or lacks the domain', () => {
    expect(() => convertHeightLayer({ type: 'Feature' }, layerInfo)).toThrow(/FeatureCollection/);
    expect(() => convertHeightLayer({ type: 'FeatureCollection', features: [] }, { fields: [] })).toThrow(/coded-value domain/);
  });
});

describe('Takapuna sample (real Auckland Council data)', () => {
  const data = JSON.parse(readFileSync('tests/fixtures/aup-height-takapuna.geojson', 'utf8'));

  it('loads the converted file into the importer', () => {
    const imp = new SiteDataImporter(new BuildingModel({}));
    expect(imp.load(data, 'takapuna')).toMatchObject({ heightLimits: 5, parcels: 0, hazardZones: 0 });
    expect(new Set(imp.features.map(f => f.maxHeightM))).toEqual(new Set([13, 22.5]));
  });

  it('applies the 13 m limit inside a 13 m feature and flags a tall building', () => {
    const building = new BuildingModel({ storeys: 20, typicalFloorHeight: 3.6, buildingWidth: 30, buildingDepth: 30 });
    const imp = new SiteDataImporter(building);
    imp.load(data, 'takapuna');
    imp.setSite(-36.79086, 174.77406);
    const result = imp.checkMassing();
    expect(result.lookup.heightLimitM).toBe(13);
    expect(result.lookup.sources.heightLimit).toBe('file');
    expect(result.status).toBe('breach');
    expect(result.issues.join(' ')).toMatch(/exceeds the 13 m limit/);
    expect(result.issues.join(' ')).not.toMatch(/assumed/);
  });

  it('falls back to the assumptions where no feature covers the site', () => {
    const imp = new SiteDataImporter(new BuildingModel({ storeys: 10, typicalFloorHeight: 3.6 }));
    imp.load(data, 'takapuna');
    const found = imp.setSite(-36.7, 174.7);
    expect(found.heightLimitM).toBeNull();
    expect(found.sources.heightLimit).toBeNull();
    expect(found.sources.setbacks).toBe('assumed');
  });

  it('says the zone height is not in the data where no feature covers the site', () => {
    const imp = new SiteDataImporter(new BuildingModel({ storeys: 10, typicalFloorHeight: 3.6 }));
    imp.load(data, 'takapuna');
    imp.setSite(-36.7, 174.7);
    const result = imp.checkMassing();
    expect(result.status).toBe('compliant');
    expect(result.notes.join(' ')).toMatch(/zone height applies/);
  });
});
