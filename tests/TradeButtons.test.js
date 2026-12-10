import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { BOQ_TRADE_CODES } from '../src/core/RequestValidation.js';
import MaterialsRegistry from '../src/core/MaterialsRegistry.js';
import { BuildingModel } from '../src/core/BuildingModel.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = readFileSync(path.join(here, '..', 'public', 'index.html'), 'utf8');

// Extract the data-trade codes from the Exports tab (the trade report buttons).
function exportTradeCodes() {
  const start = html.indexOf('id="tab-exports"');
  const end = html.indexOf('id="exportAllBtn"', start);
  const section = html.slice(start, end);
  return [...section.matchAll(/data-trade="([A-Z]+)"/g)].map(m => m[1]);
}

describe('Exports tab trade buttons', () => {
  const codes = exportTradeCodes();

  it('finds the trade buttons', () => {
    expect(codes.length).toBeGreaterThan(0);
  });

  it('every button code is accepted by /api/generate-trade-report', () => {
    const invalid = codes.filter(c => !BOQ_TRADE_CODES.includes(c));
    expect(invalid).toEqual([]);
  });

  it('every button code produces a BOQ without throwing', () => {
    const building = new BuildingModel({});
    for (const code of codes) {
      const boq = MaterialsRegistry.generateTradeSpecificBOQ(building, code);
      expect(Array.isArray(boq.lineItems), code).toBe(true);
    }
  });

  it('SITEWORKS returns earthworks and site establishment items', () => {
    const building = new BuildingModel({});
    const boq = MaterialsRegistry.generateTradeSpecificBOQ(building, 'SITEWORKS');
    expect(boq.lineItems.length).toBeGreaterThan(0);
    const cats = new Set(boq.lineItems.map(i => i.category));
    expect([...cats].every(c => ['earthworks', 'siteestablishment'].includes(c))).toBe(true);
  });
});
