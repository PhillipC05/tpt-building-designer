import { describe, it, expect } from 'vitest';
import { BuildingModel } from '../src/core/BuildingModel.js';
import DXFExporter from '../src/modules/DXFExporter.js';

const building = new BuildingModel({ storeys: 10, buildingWidth: 30, buildingDepth: 20 });
const exporter = new DXFExporter(building);

describe('DXFExporter', () => {
  it('writes a DXF file: a header, an entities section and an EOF marker', () => {
    const dxf = exporter.exportFloorPlan(1);
    expect(dxf.startsWith('  0\nSECTION')).toBe(true);
    expect(dxf).toContain('ENTITIES');
    expect(dxf.trimEnd().endsWith('EOF')).toBe(true);
  });

  it('declares the R2000 format (AC1015)', () => {
    expect(exporter.exportFloorPlan(1)).toContain('AC1015');
  });

  it('puts the floor plan on the named layers', () => {
    const dxf = exporter.exportFloorPlan(1);
    for (const layer of ['STRUCTURE', 'CORE', 'FACADE', 'TEXT']) expect(dxf).toContain(layer);
  });

  it('exports the site plan as a valid DXF file', () => {
    const dxf = exporter.exportSitePlan();
    expect(dxf.startsWith('  0\nSECTION')).toBe(true);
    expect(dxf.trimEnd().endsWith('EOF')).toBe(true);
  });

  it('writes lengths in metres: the footprint side is 30 m, not scaled to millimetres', () => {
    const dxf = exporter.exportFloorPlan(1);
    // DXF coordinates are written as text after a group code; a 30 m side must appear as 15 (half) or 30 in metres
    const numbers = dxf.split('\n').map(s => s.trim()).filter(s => /^-?\d+(\.\d+)?$/.test(s)).map(Number);
    expect(numbers.some(n => Math.abs(n - 15) < 0.01 || Math.abs(n - 30) < 0.01)).toBe(true);
    expect(numbers.some(n => Math.abs(n) > 1000)).toBe(false);
  });
});
