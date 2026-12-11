import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, existsSync, rmSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSkyscraper } from '../src/index.js';
import { ReportGenerator } from '../src/output/ReportGenerator.js';

// Writes real PDF and Excel files into a temporary folder, then removes it.
describe('ReportGenerator document export', () => {
  let dir;
  let building;

  beforeAll(() => {
    dir = mkdtempSync(path.join(os.tmpdir(), 'tpt-reports-'));
    building = createSkyscraper({ parameters: { storeys: 6, buildingWidth: 24, buildingDepth: 18, region: 'NZ' }, region: 'NZ' });
  });

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes only the Excel files when formats is ["xlsx"]', async () => {
    const out = path.join(dir, 'xlsx-only');
    const reports = await new ReportGenerator(building).exportAllReports(out, ['xlsx']);
    const files = readdirSync(out);
    expect(files.length).toBe(2);
    expect(files.every(f => f.endsWith('.xlsx'))).toBe(true);
    expect(reports.length).toBe(2);
  });

  it('writes no documents when formats is empty', async () => {
    const out = path.join(dir, 'none');
    await new ReportGenerator(building).exportAllReports(out, []);
    expect(existsSync(out) ? readdirSync(out).length : 0).toBe(0);
  });

  it('writes every document when formats is omitted', async () => {
    const out = path.join(dir, 'all');
    await new ReportGenerator(building).exportAllReports(out);
    const files = readdirSync(out);
    expect(files.length).toBe(7);
    for (const f of files) expect(statSync(path.join(out, f)).size).toBeGreaterThan(0);
  }, 120000);
});
