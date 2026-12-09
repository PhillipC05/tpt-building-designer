import { describe, it, expect } from 'vitest';
import { BuildingModel } from '../src/core/BuildingModel.js';
import { StructuralEngine } from '../src/modules/StructuralEngine.js';
import ArtificialLightingDesign from '../src/modules/ArtificialLightingDesign.js';
import SpecificationWriter from '../src/modules/SpecificationWriter.js';
import BuildingConsentPackGenerator from '../src/output/BuildingConsentPackGenerator.js';
import { TradePackGenerator } from '../src/output/TradePackGenerator.js';

function buildTower(storeys = 30) {
  const b = new BuildingModel({ storeys, buildingWidth: 30, buildingDepth: 30 });
  b.structural = new StructuralEngine(b);
  return b;
}

describe('StructuralEngine.generateRebarSchedule', () => {
  it('produces bar marks for raft, piles, columns, core walls and slabs', () => {
    const b = buildTower();
    const r = b.structural.generateRebarSchedule();
    const elements = new Set(r.bars.map(x => x.element));
    expect(elements).toEqual(new Set(['Raft slab', 'Bored piles', 'Columns', 'Core walls', 'Floor slabs']));
    expect(r.bars.every(x => x.massKg > 0)).toBe(true);
  });

  it('totals equal the sum of bar masses plus waste allowance', () => {
    const b = buildTower();
    const r = b.structural.generateRebarSchedule(1.05);
    const raw = r.bars.reduce((s, x) => s + x.massKg, 0);
    expect(r.summary.totalKg).toBe(Math.round(raw * 1.05));
    const byBar = Object.values(r.summary.byBarSizeKg).reduce((s, v) => s + v, 0);
    expect(Math.abs(byBar - r.summary.totalKg)).toBeLessThan(10);
  });

  it('scopes the groundworks pack to raft and pile bars only', () => {
    const b = buildTower();
    const pack = new TradePackGenerator(b);
    const ground = pack.generatePack('GROUNDWORKS').rebarSchedule;
    const structural = pack.generatePack('STRUCTURAL').rebarSchedule;
    expect(ground.bars.every(x => ['Raft slab', 'Bored piles'].includes(x.element))).toBe(true);
    expect(structural.bars.length).toBeGreaterThan(ground.bars.length);
    expect(pack.generatePack('STEEL').rebarSchedule).toBeUndefined();
  });
});

describe('ArtificialLightingDesign', () => {
  it('sizes fixtures so that installed power follows the lumen method', () => {
    const l = new ArtificialLightingDesign(buildTower());
    const row = l.designSpace('OPEN_OFFICE', 100);
    const lumensPerFixture = 4000 * 0.7 * 0.85;
    expect(row.fixtures).toBe(Math.ceil((400 * 100) / lumensPerFixture));
    expect(row.installedW).toBe(row.fixtures * 25);
    expect(row.achievedLux).toBeGreaterThanOrEqual(400);
  });

  it('reports compliance against the LPD limit', () => {
    const l = new ArtificialLightingDesign(buildTower());
    const row = l.designSpace('CORRIDOR', 200);
    expect(row.compliant).toBe(row.powerDensityWm2 <= row.lpdLimitWm2);
  });

  it('rejects unknown space types', () => {
    const l = new ArtificialLightingDesign(buildTower());
    expect(() => l.designSpace('NOT_A_SPACE', 10)).toThrow();
  });
});

describe('SpecificationWriter', () => {
  it('writes every trade section in three parts', () => {
    const sections = new SpecificationWriter(buildTower()).generateAll();
    expect(sections).toHaveLength(9);
    for (const s of sections) {
      expect(s.parts.general.length).toBeGreaterThan(0);
      expect(s.parts.products.length).toBeGreaterThan(0);
      expect(s.parts.execution.length).toBeGreaterThan(0);
    }
  });

  it('populates structural clauses from the building model', () => {
    const b = buildTower();
    const s = new SpecificationWriter(b).generateSection('STRUCTURAL');
    expect(s.parts.products.join(' ')).toContain(`${b.structural.core.concreteStrengthBase} MPa`);
  });
});

describe('BuildingConsentPackGenerator', () => {
  it('lists all required documents with a status each', () => {
    const b = buildTower();
    const pack = new BuildingConsentPackGenerator(b).generate();
    expect(pack.documentRegister).toHaveLength(13);
    expect(pack.documentRegister.every(d => d.status)).toBe(true);
  });

  it('flags documents whose source module is not attached as open items', () => {
    const b = buildTower();
    const pack = new BuildingConsentPackGenerator(b).generate();
    const missing = pack.openItems.filter(i => i.severity === 'MISSING');
    expect(missing.some(i => i.description.startsWith('C1'))).toBe(true);
  });

  it('renders markdown with the document register table', () => {
    const md = new BuildingConsentPackGenerator(buildTower()).toMarkdown();
    expect(md).toContain('## Document register');
    expect(md).toContain('| B1 |');
  });
});
