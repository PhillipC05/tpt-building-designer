/**
 * Golden-file regression test for the starter designs in examples/.
 *
 * Each example's headline outputs (geometry, bill of quantities, embodied carbon,
 * compliance score) are compared with tests/fixtures/golden/<name>.json. A change
 * in any of them fails the test, so a calculation change is visible in review.
 *
 * After an intentional change, regenerate the fixtures and review the diff:
 *   UPDATE_GOLDEN=1 npx vitest run tests/golden.test.js
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import path from 'path';
import { createSkyscraper } from '../src/index.js';
import materialsRegistry from '../src/core/MaterialsRegistry.js';

const EXAMPLES_DIR = 'examples';
const GOLDEN_DIR = 'tests/fixtures/golden';
const UPDATE = process.env.UPDATE_GOLDEN === '1';
const REL_TOLERANCE = 1e-6;

function headlineOutputs(parameters, region) {
  const building = createSkyscraper({ parameters, region });
  materialsRegistry.setRegion(region);
  const boq = materialsRegistry.generateBOQ(building);
  const carbon = building.carbon.calculateFullFootprint();
  const compliance = building.compliance.runFullComplianceCheck();
  return {
    storeys: building.parameters.storeys,
    totalHeightM: round(building.totalHeight, 1),
    grossFloorAreaM2: round(building.grossFloorArea, 1),
    netLettableAreaM2: round(building.netLettableArea, 1),
    facadeAreaM2: round(building.facadeArea, 1),
    boqTotalCost: round(boq.summary.totalCost, 0),
    boqTotalCarbonKg: round(boq.summary.totalCarbon, 0),
    boqLineItems: boq.lineItems.length,
    embodiedCarbonKg: round(carbon.summary.totalEmbodiedCarbon, 0),
    complianceScore: compliance.complianceScore,
  };
}

function round(value, dp) {
  const f = 10 ** dp;
  return Math.round(value * f) / f;
}

const examples = readdirSync(EXAMPLES_DIR).filter(f => f.endsWith('.json')).sort();

describe('golden outputs for the starter designs', () => {
  for (const file of examples) {
    const name = path.basename(file, '.json');
    it(`${name} matches its golden fixture`, () => {
      const { region, ...parameters } = JSON.parse(readFileSync(path.join(EXAMPLES_DIR, file), 'utf8'));
      const actual = headlineOutputs(parameters, region);
      const fixturePath = path.join(GOLDEN_DIR, `${name}.json`);

      if (UPDATE || !existsSync(fixturePath)) {
        mkdirSync(GOLDEN_DIR, { recursive: true });
        writeFileSync(fixturePath, JSON.stringify({ region, ...actual }, null, 2) + '\n');
        if (!UPDATE) throw new Error(`No golden fixture for ${name}; created ${fixturePath}. Review it and rerun.`);
        return;
      }

      const { region: _region, ...expected } = JSON.parse(readFileSync(fixturePath, 'utf8'));
      for (const [key, value] of Object.entries(expected)) {
        if (typeof value === 'number') {
          const diff = Math.abs(actual[key] - value);
          const scale = Math.max(Math.abs(value), 1);
          expect(diff / scale, `${name}.${key}: expected ${value}, got ${actual[key]}`).toBeLessThanOrEqual(REL_TOLERANCE);
        } else {
          expect(actual[key], `${name}.${key}`).toBe(value);
        }
      }
    }, 120000);
  }
});
