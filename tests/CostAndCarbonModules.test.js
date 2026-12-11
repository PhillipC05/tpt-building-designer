import { describe, it, expect } from 'vitest';
import { createSkyscraper } from '../src/index.js';
import CostEstimationEngine from '../src/modules/CostEstimationEngine.js';

// These two modules read structural and carbon results from the other attached modules,
// so the design is built with createSkyscraper (which attaches them), not a bare BuildingModel.
const design = (overrides = {}) => createSkyscraper({
  parameters: { storeys: 10, buildingWidth: 30, buildingDepth: 20, region: 'NZ', ...overrides },
  region: 'NZ',
});

describe('CostEstimationEngine', () => {
  it('totals the project as construction + preliminaries + contingencies', () => {
    const s = new CostEstimationEngine(design()).generateFullEstimate().summary;
    expect(s.totalProjectCost).toBeGreaterThan(s.constructionCost);
    expect(s.totalProjectCost).toBeCloseTo(s.constructionCost + s.preliminaries + s.contingencies, 0);
  });

  it('reports cost per m² of the gross floor area', () => {
    const s = new CostEstimationEngine(design()).generateFullEstimate().summary;
    expect(s.totalFloorArea).toBe(30 * 20 * 10);
    expect(s.costPerSqm).toBeCloseTo(s.totalProjectCost / s.totalFloorArea, 1);
  });

  it('costs more when the building is taller', () => {
    const short = new CostEstimationEngine(design({ storeys: 10 })).generateFullEstimate().summary;
    const tall = new CostEstimationEngine(design({ storeys: 20 })).generateFullEstimate().summary;
    expect(tall.totalProjectCost).toBeGreaterThan(short.totalProjectCost);
  });
});

describe('CarbonFootprintCalculator (attached as building.carbon)', () => {
  it('lifecycle carbon is embodied plus operational', () => {
    const s = design().carbon.calculateFullFootprint().summary;
    expect(s.totalEmbodiedCarbon).toBeGreaterThan(0);
    expect(s.totalLifecycleCarbon).toBe(s.totalEmbodiedCarbon + s.totalOperationalCarbon50yr);
  });

  it('per m² figure matches the lifecycle total over the floor area', () => {
    const d = design();
    const s = d.carbon.calculateFullFootprint().summary;
    const floorArea = 30 * 20 * 10;
    expect(s.carbonPerSqm).toBeCloseTo(s.totalLifecycleCarbon / floorArea, 0);
  });
});
