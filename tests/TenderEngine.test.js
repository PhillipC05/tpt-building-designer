import { describe, it, expect } from 'vitest';
import { createSkyscraper } from '../src/index.js';
import SubcontractorTenderEngine from '../src/modules/SubcontractorTenderEngine.js';

const building = createSkyscraper({
  parameters: { storeys: 10, buildingWidth: 30, buildingDepth: 20, region: 'NZ' },
  region: 'NZ',
});
const engine = new SubcontractorTenderEngine(building);

// A tender return as the HTML package exports it: each line has quantity, rate and total
const line = (code, quantity, rate) => ({ code, description: code, unit: 'm²', quantity, rate, total: quantity * rate });
const ret = (company, lineItems) => {
  const parsed = engine.parseTenderReturn({ version: 1, projectName: 'Test', trade: 'FACADE', company, submittedAt: '2026-01-01', lineItems });
  return parsed;
};

describe('SubcontractorTenderEngine', () => {
  it('builds a tender package for the trade with the project name', () => {
    const html = engine.generateTenderHTML('FACADE', { name: 'Harbour Tower' });
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('Harbour Tower');
    expect(html.toLowerCase()).toContain('facade');
  });

  it('escapes the project name so it cannot inject markup', () => {
    const html = engine.generateTenderHTML('FACADE', { name: '<img src=x onerror=alert(1)>' });
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
  });

  it('parses a tender return and totals its line items', () => {
    const parsed = ret('A Co', [line('IGU', 10, 100), line('SPANDREL', 5, 50)]);
    expect(parsed.company).toBe('A Co');
    expect(parsed.totalPrice).toBe(1250);
  });

  it('refuses a line item whose total is not a number', () => {
    expect(() => engine.parseTenderReturn({ lineItems: [{ code: 'IGU', total: 'ten' }] }))
      .toThrow(/total must be a number/);
  });

  it('flags the lowest rate for each item when comparing returns', () => {
    const a = ret('A Co', [line('IGU', 10, 100)]);
    const b = ret('B Co', [line('IGU', 10, 80)]);
    const cmp = engine.compareTenderReturns([a, b]);
    expect(cmp.subs).toEqual(['A Co', 'B Co']);
    expect(cmp.items[0].lowestRateBy).toBe('B Co');
    expect(cmp.lowestTender.company).toBe('B Co');
  });
});
