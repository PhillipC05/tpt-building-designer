#!/usr/bin/env node
/**
 * Start the web GUI with a prefilled design and open it in the default browser.
 *
 *   npm run demo                                   # reference 60-storey Auckland tower
 *   npm run demo -- --params examples/sydney-commercial-25-storey.json
 *   npm run demo -- --port 4000 --no-open
 *
 * The design is passed in the URL fragment (the same share-link format the GUI uses), so the
 * server never sees it. Ctrl+C stops the server this script started and nothing else.
 */

import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const { values: opts } = parseArgs({
  options: {
    params: { type: 'string', default: join('examples', 'auckland-60-storey.json') },
    port: { type: 'string', default: '3737' },
    'no-open': { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false },
  },
  strict: true,
});

if (opts.help) {
  console.log('Usage: npm run demo -- [--params <file>] [--port <n>] [--no-open]');
  process.exit(0);
}

const port = Number(opts.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`--port must be a port number, got "${opts.port}"`);
  process.exit(1);
}

// Build the same share-link fragment the GUI's "Copy Share Link" makes
const { region, ...rest } = JSON.parse(readFileSync(resolve(root, opts.params), 'utf8'));
const design = {};
for (const key of ['storeys', 'buildingWidth', 'buildingDepth', 'typicalFloorHeight', 'coreRatio']) {
  if (rest[key] !== undefined) design[key] = rest[key];
}
if (region) design.region = region;
const fragment = Buffer.from(JSON.stringify(design), 'utf8').toString('base64url');
const url = `http://localhost:${port}/#design=${fragment}`;

const server = spawn(process.execPath, ['server.js'], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  stdio: 'inherit',
});

const stop = () => {
  if (!server.killed) server.kill();
};
process.on('SIGINT', () => { stop(); process.exit(0); });
process.on('SIGTERM', () => { stop(); process.exit(0); });
server.on('exit', code => process.exit(code ?? 0));

async function waitForServer(timeoutMs = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`http://localhost:${port}/api/v1/health`);
      if (res.ok) return true;
    } catch {
      // not listening yet
    }
    await new Promise(r => setTimeout(r, 300));
  }
  return false;
}

function openBrowser(target) {
  if (process.platform === 'win32') spawnSync('cmd', ['/c', 'start', '', target], { stdio: 'ignore' });
  else if (process.platform === 'darwin') spawnSync('open', [target], { stdio: 'ignore' });
  else spawnSync('xdg-open', [target], { stdio: 'ignore' });
}

const ready = await waitForServer();
if (!ready) {
  console.error(`The server did not answer on port ${port} within 15 seconds. Is the port in use?`);
  stop();
  process.exit(1);
}

console.log(`Demo design: ${opts.params}`);
console.log(`Open: ${url}`);
console.log('Press Ctrl+C to stop the server.');
if (!opts['no-open']) openBrowser(url);
