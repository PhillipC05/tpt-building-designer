/**
 * Browser smoke test for the web GUI.
 *
 * Starts the Express server, drives the GUI in a real browser and fails on
 * any console error, uncaught page error, or broken interaction.
 *
 *   npm run test:e2e
 *
 * Uses the installed Chrome (PW_CHANNEL=chrome by default). Set PW_CHANNEL=""
 * to use a Playwright-managed browser instead (requires `npx playwright install chromium`).
 */

import { spawn } from 'child_process';
import { chromium } from 'playwright-core';

const BASE = 'http://localhost:3737';
const CHANNEL = process.env.PW_CHANNEL ?? 'chrome';

async function waitForServer(timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/v1/health`);
      if (r.ok) return;
    } catch { /* not up yet */ }
    await new Promise(res => setTimeout(res, 500));
  }
  throw new Error('Server did not start within 30s');
}

const failures = [];
const check = async (name, fn) => {
  try {
    await fn();
    console.log(`  ok    ${name}`);
  } catch (err) {
    failures.push(`${name}: ${err.message.split('\n')[0]}`);
    console.log(`  FAIL  ${name}: ${err.message.split('\n')[0]}`);
  }
};

const server = spawn(process.execPath, ['server.js'], { stdio: 'ignore' });
let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ channel: CHANNEL || undefined, headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });

  const issues = [];
  page.on('console', m => { if (m.type() === 'error') issues.push(`console: ${m.text()}`); });
  page.on('pageerror', e => issues.push(`pageerror: ${e.message}`));

  await page.goto(BASE, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => document.getElementById('stat-height')?.textContent.trim() !== '', null, { timeout: 60000 });

  await check('model loads with a height statistic', async () => {
    const h = (await page.textContent('#stat-height')).trim();
    if (!/\d/.test(h)) throw new Error(`unexpected height "${h}"`);
  });

  await check('changing storeys and applying updates the height', async () => {
    const before = (await page.textContent('#stat-height')).trim();
    await page.fill('#param-storeys', '30');
    await page.click('#updateBtn');
    await page.waitForFunction(b => document.getElementById('stat-height').textContent.trim() !== b, before, { timeout: 15000 });
  });

  await check('carbon budget preset updates the budget status', async () => {
    await page.click('[data-preset="NZ_PATHWAY"]');
    await page.waitForFunction(() => /tCO₂e/.test(document.getElementById('carbon-budget-status').textContent), null, { timeout: 15000 });
  });

  await check('trade pack report renders line items', async () => {
    await page.click('[data-trade="STRUCTURAL"]');
    await page.waitForSelector('#tradePackModal', { timeout: 20000 });
    const rows = await page.locator('#tradePackModal tbody tr').count();
    if (rows === 0) throw new Error('modal rendered with no line items');
    await page.click('#closeTradeModal');
  });

  await check('floor layouts modal opens and closes', async () => {
    await page.click('#floorPlanBtn');
    await page.click('#closeFloorModal');
  });

  await check('animation controls start and stop', async () => {
    await page.click('#animateBtn');
    await page.click('#anim-play');
    await page.click('#anim-pause');
  });

  await check('save version button runs without error', async () => {
    await page.click('#saveBtn');
  });

  if (issues.length) failures.push(...issues.map(i => `page error -> ${i}`));
  if (issues.length) console.log(`  ${issues.length} browser error(s) recorded`);
} catch (err) {
  failures.push(`setup: ${err.message}`);
} finally {
  if (browser) await browser.close();
  server.kill();
}

if (failures.length) {
  console.error(`\nE2E FAILED (${failures.length}):\n  - ${failures.join('\n  - ')}`);
  process.exit(1);
}
console.log('\nE2E PASSED');
