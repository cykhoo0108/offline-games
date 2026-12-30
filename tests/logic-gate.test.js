// tools/gate.js (the release gate runner, dev-only): what a recheck runs, when it goes to the full gate, the verdict.
const test = require('node:test');
const assert = require('node:assert');
const { classify, swDiffDataOnly, verdictFor } = require('../tools/gate.js');

const D = { groups: [
  { id: 'e2e-target', deps: ['e2e-target.js'], games: ['target'], text: '' },
  { id: 'e2e-sudoku', deps: ['e2e-sudoku.js'], games: ['sudoku'], text: '' },
  { id: 'e2e-smoke', deps: ['e2e-smoke.js'], games: [], text: '' },
] };
const diff = (lines) => 'diff --git a/sw.js b/sw.js\n--- a/sw.js\n+++ b/sw.js\n@@ -8 +8 @@\n' + lines.join('\n') + '\n';

test('gate: sw.js version bump and precache paths are data, any other sw.js line is code', () => {
  assert.strictEqual(swDiffDataOnly(diff(["-const CACHE_VERSION = 'v1.1.0';", "+const CACHE_VERSION = 'v1.2.0';", "+  './games/x/a.js',", "-  './img/old.webp',"])), true);
  assert.strictEqual(swDiffDataOnly(diff(["+self.addEventListener('fetch', () => {});"])), false);
  assert.strictEqual(swDiffDataOnly(diff(["-  const hit = await caches.match(req);", "+  const hit = null;"])), false);
  assert.strictEqual(swDiffDataOnly(diff(["+const CACHE_PREFIX = 'x-';"])), false);
});

test('gate: a code change in sw.js alone goes to the full gate', () => {
  const c = classify(['sw.js'], 'base', D, () => swDiffDataOnly(diff(["+  return fetch(e.request);"])));
  assert.strictEqual(c.full, 'sw.js logic changed');
  const v = classify(['sw.js'], 'base', D, () => true);
  assert.strictEqual(v.full, null);
});

test('gate: shared files go to the full gate, a game change picks its groups', () => {
  assert.match(classify(['css/common.css'], 'base', D).full, /shared file css\/common\.css/);
  assert.match(classify(['js/stats.js'], 'base', D).full, /shared file js\/stats\.js/);
  assert.match(classify(['index.html'], 'base', D).full, /shared file index\.html/);
  const c = classify(['games/target/target.js', 'README.md'], 'base', D);
  assert.strictEqual(c.full, null);
  assert.ok(c.groups.has('e2e-target') && !c.groups.has('e2e-sudoku'));
  assert.ok(['e2e-pages', 'e2e-smallscreen', 'e2e-ipad'].every((g) => c.groups.has(g)));
});

test('gate: --only never says PASS', () => {
  assert.strictEqual(verdictFor('only', []), 'PARTIAL');
  assert.strictEqual(verdictFor('only', ['e2e-target']), 'FAIL');
  assert.strictEqual(verdictFor('full', []), 'PASS');
  assert.strictEqual(verdictFor('recheck', []), 'PASS');
  assert.strictEqual(verdictFor('recheck', ['logic']), 'FAIL');
});
