// Logic tests for Sudoku UR finder (v1.286.0, games/sudoku/sudoku-ur.js): finds a unique rectangle (type 1) from the
// player's notes only, ignores cells with no notes, none when the pair notes differ, lists several, agrees with the
// stepper on the Learn lesson positions, and the lines it says.
// Run: node --test tests/logic-sudoku-ur.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const St = require('../games/sudoku/sudoku-steps.js');
const UR = require('../games/sudoku/sudoku-ur.js');
const L = require('../games/sudoku/sudoku-learn.js');

const mask = (...ds) => ds.reduce((m, d) => m | (1 << d), 0);
function board() { return { v: new Array(81).fill(0), n: new Array(81).fill(0) }; }
// rows 1-2, columns 1 and 4: cells 0, 3, 9, 12 (boxes top-left and top)
function rect(b) { b.n[0] = mask(1, 2); b.n[3] = mask(1, 2); b.n[9] = mask(1, 2); b.n[12] = mask(1, 2, 5); return b; }

test('finds a unique rectangle from the notes: the four cells, the pair and the cell that loses it', () => {
  const b = rect(board());
  const f = UR.find(b.v, b.n);
  assert.equal(f.length, 1);
  assert.deepEqual(f[0].four, [0, 3, 9, 12]);
  assert.deepEqual(f[0].pair, [1, 2]);
  assert.equal(f[0].odd, 12);
  const m = UR.marks(f[0]);
  assert.equal(m[0], 'tr-pat');
  assert.equal(m[12], 'tr-pat tr-clr tr-c1 tr-c2');
  assert.equal(UR.say(f, 0), 'Unique rectangle on 1 and 2: row 2, column 4 can lose 1 and 2.');
});

test('cells with no notes are never read (no filling in of missing notes)', () => {
  const b = rect(board());
  b.n[12] = 0;   // the fourth cell has no notes: even though its candidates may be 1 2 5, nothing is found
  assert.equal(UR.find(b.v, b.n).length, 0);
  assert.equal(UR.bare(b.v, b.n), 78);
  assert.equal(UR.say([], 0, UR.bare(b.v, b.n)), 'No unique rectangle in your notes. Some empty cells have no notes: add notes first.');
  const c = rect(board()); c.v[3] = 7;   // a filled corner breaks the rectangle
  assert.equal(UR.find(c.v, c.n).length, 0);
});

test('none when the pair notes differ, or the odd cell lacks the pair, or it spans one or four boxes', () => {
  let b = rect(board()); b.n[9] = mask(1, 3);
  assert.equal(UR.find(b.v, b.n).length, 0, 'pair notes differ');
  b = rect(board()); b.n[12] = mask(1, 5);
  assert.equal(UR.find(b.v, b.n).length, 0, 'odd cell lacks 2');
  b = rect(board()); b.n[12] = mask(1, 2);
  assert.equal(UR.find(b.v, b.n).length, 0, 'all four just 1 2: no extra note to clear');
  b = board(); [0, 1, 9, 10].forEach((x) => { b.n[x] = mask(1, 2); }); b.n[10] = mask(1, 2, 4);
  assert.equal(UR.find(b.v, b.n).length, 0, 'one box only');
  b = board(); [0, 40, 4, 36].forEach((x) => { b.n[x] = mask(1, 2); }); b.n[40] = mask(1, 2, 4);
  assert.equal(UR.find(b.v, b.n).length, 0, 'four boxes');
  assert.equal(UR.say([], 0, 0), 'No unique rectangle in your notes.');
});

test('lists several, and says which one is lit', () => {
  const b = rect(board());
  b.n[57] = mask(3, 4); b.n[60] = mask(3, 4); b.n[75] = mask(3, 4); b.n[78] = mask(3, 4, 9);   // rows 7, 9, columns 4, 7
  const f = UR.find(b.v, b.n);
  assert.equal(f.length, 2);
  assert.equal(f[1].odd, 78);
  assert.match(UR.say(f, 1), / 2 of 2\.$/);
});

test('agrees with the stepper on the Unique rectangle lesson positions (notes as shown)', () => {
  const pos = L.grids('unique-rect').pos;
  assert.ok(pos.length >= 2);
  pos.forEach((p, i) => {
    const P = L.position('unique-rect', i);
    const f = UR.find(P.g, P.c);
    assert.ok(f.length >= 1, 'position ' + i);
    assert.equal(f[0].odd, P.mv.odd, 'position ' + i);
    assert.deepEqual(f[0].pair, P.mv.digits);
    assert.equal(St.find('uniqueRect', P.g, P.c).odd, f[0].odd);
  });
});
