// Runs the unit suite. Known intermittent failure: Vitest reports "reading 'config'" at load time for every
// test file and runs no tests (see TODO.md). It is retried once, and only when that exact signature appears
// with no tests run. A real failure, or a second load failure, is reported and fails the run.
import { spawnSync } from 'node:child_process';

const SIGNATURE = "reading 'config'";
const isLoadFailure = (out) => out.includes(SIGNATURE) && /Tests\s+no tests/.test(out);

function runOnce() {
  const result = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const out = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  return { code: result.status ?? 1, out };
}

let attempt = runOnce();
if (attempt.code !== 0 && isLoadFailure(attempt.out)) {
  console.log("\n[run-tests] Vitest failed to load the test files (\"reading 'config'\"), no tests ran. Retrying once.\n");
  attempt = runOnce();
}
process.stdout.write(attempt.out);
if (attempt.code !== 0 && isLoadFailure(attempt.out)) {
  console.log('[run-tests] The load failure happened again. Check TODO.md for the open investigation.');
}
process.exit(attempt.code);
