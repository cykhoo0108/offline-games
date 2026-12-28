#!/usr/bin/env node
// Release gate (v1.246.2): the logic suite, then the smoke e2e (every page, no errors). Dev-only, not shipped.
// Exit 0 only when both pass. Run from anywhere: node tools/release-check.js [--jobs N]
//   --jobs N   logic files at a time (default 2; the build machine is shared) and smoke pages at a time (default 4)
// The smoke step needs Playwright: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>].
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const i = process.argv.indexOf('--jobs');
const JOBS = i > 0 ? Math.max(1, +process.argv[i + 1] || 1) : 0;
const tests = fs.readdirSync(path.join(ROOT, 'tests')).filter((f) => f.endsWith('.test.js')).sort().map((f) => path.join('tests', f));

function run(label, args) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit', env: process.env });
  const ok = r.status === 0;
  console.log(`release-check: ${label} ${ok ? 'ok' : 'FAILED'} (${Math.round((Date.now() - t0) / 1000)} s)`);
  return ok;
}

// v1.251.4: a missing Playwright is an environment slip, not a failed test. Say how to fix it, before the long logic run.
function playwrightHint() {
  try { require.resolve('playwright', { paths: [ROOT].concat((process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)) }); return true; } catch (e) { /* not found */ }
  console.log('release-check: cannot find the playwright module, so the smoke e2e cannot run.\n' +
    '  Set NODE_PATH to the folder that holds node_modules/playwright, for example:\n' +
    '    export NODE_PATH=<dir>/node_modules\n' +
    '  If Chromium then fails to launch (its headless shell revision is missing), point E2E_CHROME at an installed one:\n' +
    '    export E2E_CHROME=~/.cache/ms-playwright/chromium_headless_shell-<rev>/chrome-headless-shell-linux64/chrome-headless-shell\n' +
    '  See tests/TESTING.md.');
  return false;
}
if (!playwrightHint()) { console.log('release-check: FAIL'); process.exit(1); }

const logic = run('logic', ['--test', '--test-concurrency=' + (JOBS || 2), '--test-reporter=./tests/short-reporter.mjs'].concat(tests));
// Run one suite at a time: the smoke test starts only after the logic suite is done.
const smoke = run('smoke', ['tests/e2e-smoke.js', '--jobs', String(JOBS || 4)]);
console.log('release-check: ' + (logic && smoke ? 'PASS' : 'FAIL'));
process.exit(logic && smoke ? 0 : 1);
