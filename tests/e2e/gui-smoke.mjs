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

// Use a dedicated port so a running dev server (npm run web, port 3737) is never
// tested by mistake. Set E2E_PORT to override.
const PORT = Number(process.env.E2E_PORT) || 3747;
const BASE = `http://localhost:${PORT}`;
const CHANNEL = process.env.PW_CHANNEL ?? 'chrome';

async function waitForServer(server, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (server.exitCode !== null) throw new Error(`Test server exited early (code ${server.exitCode}); is port ${PORT} in use?`);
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

const server = spawn(process.execPath, ['server.js'], { stdio: 'ignore', env: { ...process.env, PORT: String(PORT) } });
let browser;
try {
  await waitForServer(server);
  browser = await chromium.launch({ channel: CHANNEL || undefined, headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  // Skip the first-run tour so its modal does not block the checks below
  await context.addInitScript(() => localStorage.setItem('tpt_tour_done', '1'));
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const page = await context.newPage();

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

  await check('out-of-range storeys is flagged and not applied', async () => {
    const before = await page.textContent('#stat-height');
    await page.fill('#param-storeys', '500');
    await page.click('#updateBtn');
    const invalid = await page.$('#param-storeys:invalid');
    if (!invalid) throw new Error('storeys 500 was not marked invalid');
    if ((await page.textContent('#stat-height')) !== before) throw new Error('invalid storeys changed the model');
    await page.fill('#param-storeys', '60');
    await page.click('#updateBtn');
  });

  await check('AI settings dialog opens with focus inside and closes on Escape', async () => {
    await page.click('#moreMenu > summary');
    await page.click('#aiSettingsBtn');
    await page.waitForSelector('#aiSettingsModal', { timeout: 5000 });
    const focusInside = await page.evaluate(() => !!document.getElementById('aiSettingsModal').contains(document.activeElement));
    if (!focusInside) throw new Error('focus did not move into the dialog');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#aiSettingsModal', { state: 'detached', timeout: 5000 });
  });

  await check('carbon budget and GIS inputs are validated', async () => {
    await page.fill('#carbon-budget-input', '0');
    await page.click('#carbon-budget-set');
    if (!(await page.$('#carbon-budget-input:invalid'))) throw new Error('budget 0 was not rejected');
    await page.fill('#carbon-budget-input', '');
    await page.fill('#gis-address', '');
    await page.click('#gis-load-btn');
    if (!(await page.$('#gis-address:invalid'))) throw new Error('empty GIS address was not rejected');
  });

  await check('sidebars stack on a narrow window and the page still works', async () => {
    await page.setViewportSize({ width: 700, height: 900 });
    const dir = await page.$eval('#main-row', el => getComputedStyle(el).flexDirection);
    await page.setViewportSize({ width: 1600, height: 1000 });
    if (dir !== 'column') throw new Error(`main row is ${dir}, expected column`);
  });

  await check('site data file loads and reports what it contains', async () => {
    await page.setInputFiles('#site-data-file', 'tests/fixtures/site-data-sample.geojson');
    await page.waitForFunction(() => /Loaded site-data-sample/.test(document.getElementById('site-data-status').textContent), null, { timeout: 10000 });
    const status = await page.textContent('#site-data-status');
    if (!/1 height limit/.test(status) || !/1 parcel/.test(status)) throw new Error(`unexpected status: ${status}`);
  });

  await check('site assumptions show defaults and reject invalid values', async () => {
    // The page starts on the generic baseline, which has no setbacks. NZ has built-in defaults.
    await page.selectOption('#param-region', 'NZ');
    await page.waitForFunction(() => document.getElementById('as-front').value === '8', null, { timeout: 5000 });
    const front = await page.inputValue('#as-front');
    const side = await page.inputValue('#as-side');
    const rear = await page.inputValue('#as-rear');
    if (front !== '8' || side !== '5' || rear !== '6') throw new Error(`defaults are ${front}/${side}/${rear}, expected 8/5/6`);
    await page.click('summary:has-text("Assumptions (used where")');
    await page.fill('#as-height', '0');
    await page.dispatchEvent('#as-height', 'change');
    await page.waitForSelector('.toast', { timeout: 5000 });
    const value = await page.inputValue('#as-height');
    if (value !== '') throw new Error(`invalid height was kept as "${value}"`);
  });

  await check('changing region resets assumptions to that region\'s defaults', async () => {
    await page.selectOption('#param-region', 'AU');
    await page.waitForFunction(() => document.getElementById('as-front').value === '', null, { timeout: 5000 });
    const side = await page.inputValue('#as-side');
    if (side !== '') throw new Error(`AU side setback is "${side}", expected empty (no AU defaults)`);
    await page.selectOption('#param-region', 'NZ');
    await page.waitForFunction(() => document.getElementById('as-front').value === '8', null, { timeout: 5000 });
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

  await check('a region outside the standards table (Japan) still produces a trade report', async () => {
    // Before the region catalogue the server rejected every GUI region except the 12 with standards data
    await page.selectOption('#param-region', 'JP');
    const [request] = await Promise.all([
      page.waitForRequest(r => r.url().includes('generate-trade-report')),
      page.click('[data-trade="STRUCTURAL"]'),
    ]);
    if (JSON.parse(request.postData()).parameters.region !== 'JP') throw new Error('the page did not send region JP to the server');
    await page.waitForSelector('#tradePackModal', { timeout: 20000 });
    const rows = await page.locator('#tradePackModal tbody tr').count();
    if (rows === 0) throw new Error('modal rendered with no line items for JP');
    await page.click('#closeTradeModal');
    await page.selectOption('#param-region', 'NZ');
  });

  await check('region data: edits are validated, saved, sent to the server and can be reset', async () => {
    await page.selectOption('#param-region', 'JP');
    await page.evaluate(() => { document.querySelector('details[data-sec="region"]').open = true; });
    const basis = await page.textContent('#region-basis');
    if (!/No loads or hazard data for Japan/.test(basis)) throw new Error(`basis note says: ${basis}`);
    // An invalid edit is refused and the field goes back
    await page.fill('#rg-live', '-1');
    await page.dispatchEvent('#rg-live', 'change');
    await page.waitForSelector('.toast', { timeout: 5000 });
    if ((await page.inputValue('#rg-live')) === '-1') throw new Error('invalid live load was kept');
    // Valid edits are applied, badged and saved
    await page.fill('#rg-live', '4.5');
    await page.dispatchEvent('#rg-live', 'change');
    await page.fill('#rg-price', '2');
    await page.dispatchEvent('#rg-price', 'change');
    await page.waitForFunction(() => document.querySelector('[data-badge="loads"]').textContent === 'edited by you', null, { timeout: 5000 });
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tpt_region_overrides')).JP);
    if (saved.loads.value.live !== 4.5 || saved.pricingFactor.value !== 2) throw new Error('edits were not saved');
    // The pricing edit reaches the server
    const [request] = await Promise.all([
      page.waitForRequest(r => r.url().includes('generate-trade-report')),
      page.click('[data-trade="STRUCTURAL"]'),
    ]);
    const sent = JSON.parse(request.postData()).parameters;
    if (sent.region !== 'JP' || sent.pricingFactor !== 2) throw new Error(`server got region ${sent.region}, pricingFactor ${sent.pricingFactor}`);
    await page.waitForSelector('#tradePackModal', { timeout: 20000 });
    await page.click('#closeTradeModal');
    // Reset goes back to the generic values
    await page.click('#rg-reset');
    await page.waitForFunction(() => document.querySelector('[data-badge="loads"]').textContent === 'generic placeholder', null, { timeout: 5000 });
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('tpt_region_overrides') || '{}').JP);
    if (after !== undefined) throw new Error('reset left saved edits behind');
    await page.selectOption('#param-region', 'NZ');
  });

  await check('NZ hazard preset fills the seismic factor, and sources are listed', async () => {
    await page.selectOption('#param-region', 'NZ');
    await page.evaluate(() => { document.querySelector('details[data-sec="region"]').open = true; });
    await page.waitForFunction(() => !document.getElementById('rg-preset-wrap').classList.contains('hidden'), null, { timeout: 5000 });
    await page.selectOption('#rg-preset', { label: 'Auckland (Z 0.13)' });
    await page.waitForFunction(() => document.getElementById('rg-seismic').value === '0.13', null, { timeout: 5000 });
    const links = await page.locator('#rg-sources a').count();
    if (links === 0) throw new Error('no source links shown for NZ');
    // Put the region back to its default so later checks see the usual values
    await page.click('#rg-reset');
    await page.waitForFunction(() => document.getElementById('rg-seismic').value === '0.4', null, { timeout: 5000 });
  });

  await check('every trade report button produces a report', async () => {
    const codes = await page.$$eval('#tab-exports button[data-trade]', els => els.map(e => e.dataset.trade));
    for (const code of codes) {
      await page.click(`#tab-exports button[data-trade="${code}"]`);
      await page.waitForFunction(() => /generated successfully|Failed/.test(document.getElementById('statusText').textContent), null, { timeout: 20000 });
      const status = await page.textContent('#statusText');
      if (!status.includes('generated successfully')) throw new Error(`${code}: ${status}`);
      if (await page.$('#closeTradeModal')) await page.click('#closeTradeModal');
    }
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

  await check('save version dialog saves and confirms the location', async () => {
    await page.click('#saveBtn');
    await page.fill('#saveVersionName', 'Smoke test version');
    await page.click('.modal-foot button:has-text("Save")');
    await page.waitForSelector('.modal-backdrop', { state: 'detached', timeout: 5000 });
    const status = await page.textContent('#statusText');
    if (!status.includes('this browser')) throw new Error(`status does not say where it saved: ${status}`);
  });

  await check('share button copies a link that reproduces the form', async () => {
    await page.fill('#param-storeys', '25');
    await page.click('#moreMenu > summary');
    await page.click('#shareBtn');
    await page.waitForFunction(() => document.getElementById('statusText').textContent.includes('copied'), null, { timeout: 10000 });
    const url = await page.evaluate(() => navigator.clipboard.readText());
    const encoded = new URL(url).hash.replace('#design=', '');
    const shared = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (shared.storeys !== 25) throw new Error(`link carries storeys ${shared.storeys}, expected 25`);
  });

  await check('from-a-brief wizard opens and explains the missing key', async () => {
    await page.click('#moreMenu > summary');
    await page.click('#briefBtn');
    await page.waitForSelector('#briefModal', { timeout: 5000 });
    const generateDisabled = await page.$eval('#briefGenerate', (b) => b.disabled);
    if (!generateDisabled) throw new Error('generate button should be disabled without an AI key');
    await page.click('#closeBrief');
    await page.waitForSelector('#briefModal', { state: 'detached', timeout: 5000 });
  });

  await check('from-a-brief wizard applies suggested parameters to the form', async () => {
    const briefPage = await context.newPage();
    try {
      await briefPage.addInitScript(() => {
        localStorage.setItem('tpt_ai_config', JSON.stringify({ anthropic: { apiKey: 'test-key', model: 'mock-model' } }));
      });
      await briefPage.route('https://api.anthropic.com/**', (route) => {
        const reply = JSON.stringify({ storeys: 18, buildingWidth: 30, buildingDepth: 28, typicalFloorHeight: 3.6, region: 'NZ', notes: 'mock' });
        route.fulfill({
          status: 200,
          headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: [{ type: 'text', text: reply }] }),
        });
      });
      await briefPage.goto(BASE, { waitUntil: 'load', timeout: 60000 });
      await briefPage.waitForSelector('#param-storeys', { timeout: 30000 });
      await briefPage.click('#moreMenu > summary');
      await briefPage.click('#briefBtn');
      await briefPage.fill('#briefText', '18 storey office on a 30 m site');
      await briefPage.click('#briefGenerate');
      await briefPage.waitForSelector('#briefApply:not(.hidden)', { timeout: 15000 });
      await briefPage.click('#briefApply');
      await briefPage.waitForSelector('#briefModal', { state: 'detached', timeout: 5000 });
      const storeys = await briefPage.$eval('#param-storeys', (el) => el.value);
      if (storeys !== '18') throw new Error(`storeys form value is ${storeys}, expected 18`);
    } finally {
      await briefPage.close();
    }
  });

  await check('opening a share link loads its design', async () => {
    const encoded = Buffer.from(JSON.stringify({
      storeys: 12, buildingWidth: 30, buildingDepth: 24, typicalFloorHeight: 3.4, coreRatio: 0.2, region: 'NZ',
    })).toString('base64url');
    const linked = await context.newPage();
    try {
      await linked.goto(`${BASE}/#design=${encoded}`, { waitUntil: 'load', timeout: 60000 });
      await linked.waitForFunction(() => document.getElementById('param-storeys').value === '12', null, { timeout: 60000 });
      const height = (await linked.textContent('#stat-height')).trim();
      if (height.startsWith('244')) throw new Error(`statistics still show the default tower (${height})`);
    } finally {
      await linked.close();
    }
  });

  await check('item rates: a share link applies the rate, shows it and sends it to the server', async () => {
    const encoded = Buffer.from(JSON.stringify({
      storeys: 12, buildingWidth: 30, buildingDepth: 24, typicalFloorHeight: 3.4, coreRatio: 0.2, region: 'NZ',
      rateOverrides: { facade: { IGU_10_16_8: 555 } },
    })).toString('base64url');
    const linked = await context.newPage();
    try {
      await linked.goto(`${BASE}/#design=${encoded}`, { waitUntil: 'load', timeout: 60000 });
      await linked.waitForFunction(() => document.getElementById('param-storeys').value === '12', null, { timeout: 60000 });
      const saved = await linked.evaluate(() => JSON.parse(localStorage.getItem('tpt_rate_overrides')).facade.IGU_10_16_8);
      if (saved !== 555) throw new Error(`rate not saved from share link: ${saved}`);
      await linked.evaluate(() => { document.querySelector('details[data-sec="item-rates"]').open = true; });
      const shown = await linked.inputValue('input[data-code="IGU_10_16_8"]');
      if (shown !== '555') throw new Error(`rate table shows ${shown}`);
      const [request] = await Promise.all([
        linked.waitForRequest(r => r.url().includes('generate-trade-report')),
        linked.click('[data-trade="FACADE"]'),
      ]);
      const sent = JSON.parse(request.postData()).parameters;
      if (sent.rateOverrides?.facade?.IGU_10_16_8 !== 555) throw new Error('server did not receive the rate');
      await linked.waitForSelector('#tradePackModal', { timeout: 20000 });
      await linked.click('#closeTradeModal');
      await linked.evaluate(() => localStorage.removeItem('tpt_rate_overrides'));
    } finally {
      await linked.close();
    }
  });

  await check('Sky Tower preset: the core ratio shows the value the model applied (50%, not 70%)', async () => {
    await page.selectOption('#building-preset', 'sky_tower');
    await page.click('#loadPresetBtn');
    await page.waitForFunction(() => document.getElementById('coreRatioValue').textContent === '50%', null, { timeout: 10000 });
    const slider = Number(await page.inputValue('#param-coreRatio'));
    if (slider !== 0.5) throw new Error(`slider shows ${slider}, expected 0.5`);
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
