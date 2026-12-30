// Logic tests for Sudoku Ring count (v1.286.0, games/sudoku/sudoku-ring.js): corner and ring counts on known grids,
// the lit columns, the unlock from the Learn save, and the strip's label rows.
// Run: node --test tests/logic-sudoku-ring.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const St = require('../games/sudoku/sudoku-steps.js');
const R = require('../games/sudoku/sudoku-ring.js');

const SOLVED = '534678912672195348198342567859761423426853791713924856961537284287419635345286179'.split('').map(Number);

test('corners and ring are 16 cells each, apart, and the ring skips the middle box', () => {
  assert.equal(St.CORNERS.length, 16);
  assert.equal(St.RING.length, 16);
  St.RING.forEach((x) => { assert.ok(St.CORNERS.indexOf(x) < 0); assert.notEqual(St.BOX[x], 4); });
  St.CORNERS.forEach((x) => assert.ok([0, 2, 6, 8].indexOf(St.BOX[x]) >= 0));
});

test('a solved grid: every digit has the same count in corners and ring, nothing lit', () => {
  const rows = R.rows(SOLVED);
  assert.equal(rows.length, 9);
  rows.forEach((r, n) => { assert.equal(r.d, n + 1); assert.equal(r.a, r.b); assert.equal(r.hot, false); });
  assert.equal(rows.reduce((s, r) => s + r.a, 0), 16);
  assert.equal(rows.reduce((s, r) => s + r.b, 0), 16);
});

test('known counts on a part grid: only placed digits count, open cells light the columns that differ', () => {
  const g = new Array(81).fill(0);
  g[0] = 5; g[1] = 5;            // two 5s in the top-left corner box (row 1, columns 1-2)
  g[20] = 5;                     // a 5 at row 3, column 3: a ring cell
  g[80] = 7;                     // a 7 in the bottom-right corner box
  const rows = R.rows(g);
  assert.deepEqual(rows.map((r) => [r.a, r.b]), [[0, 0], [0, 0], [0, 0], [0, 0], [2, 1], [0, 0], [1, 0], [0, 0], [0, 0]]);
  assert.deepEqual(rows.filter((r) => r.hot).map((r) => r.d), [5, 7]);
  assert.equal(rows[0].openA, 13);
  assert.equal(rows[0].openB, 15);
});

test('the same numbers as Steps.ringTally on a lesson-like grid (solved less 10 cells)', () => {
  const g = SOLVED.slice();
  [0, 8, 20, 24, 56, 60, 72, 80, 30, 50].forEach((x) => { g[x] = 0; });
  const t = St.ringTally(g);
  R.rows(g).forEach((r, n) => { assert.equal(r.a, t[n][0]); assert.equal(r.b, t[n][1]); });
});

test('unlocked only once lesson 28 (ring) has its tick', () => {
  assert.equal(R.unlocked(null), false);
  assert.equal(R.unlocked({ v: 1, l: {} }), false);
  assert.equal(R.unlocked({ v: 1, l: { ring: { t: 0, p: 2 } } }), false);
  assert.equal(R.unlocked({ v: 1, l: { ring: { t: 1, p: 0 } } }), true);
});

test('strip HTML: the label column is blank by the digits, then Corners, then Ring', () => {
  const html = R.html(R.rows(SOLVED), (r) => r.d === 3);
  const label = html.match(/^<span class="l-tl">(.*?)<\/span><span class="l-tc/)[1];
  const lines = label.split('<br>');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^<b[^>]*>&nbsp;<\/b><span class="l-tla">Corners<\/span>$/);   // digit row blank, then Corners
  assert.equal(lines[1], 'Ring');
  assert.equal((html.match(/l-tc-on/g) || []).length, 1);
  assert.match(R.label(R.rows(SOLVED)), /^Count: 1: corners \d, ring \d;/);
});
