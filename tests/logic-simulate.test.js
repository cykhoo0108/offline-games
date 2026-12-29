// v1.263.0 Simulate (js/simulate.js): enter copies the board, reset puts it back, submit returns the clone's changes
// and puts the real board back, check drops a bad save. Run: node --test tests/logic-simulate.test.js
const test = require('node:test');
const assert = require('node:assert');
const Sim = require('../js/simulate.js');

function grid() { return { values: [5, 0, 0, 3], notes: [0, 6, 0, 0], history: [[[1, 0, 0]]], mistakes: 1 }; }

test('enter clones the fields, starts an empty Undo list, and keeps the real board apart', () => {
  const S = grid();
  assert.strictEqual(Sim.on(S), false);
  assert.strictEqual(Sim.enter(S, ['values', 'notes']), true);
  assert.strictEqual(Sim.on(S), true);
  assert.deepStrictEqual(S.history, []);
  assert.deepStrictEqual(Sim.history(S), [[[1, 0, 0]]]);
  S.values[1] = 9; S.notes[1] = 0;
  assert.deepStrictEqual(S.sim.real.values, [5, 0, 0, 3]);
  assert.deepStrictEqual(S.sim.real.notes, [0, 6, 0, 0]);
  assert.strictEqual(Sim.enter(S, ['values', 'notes']), false, 'a second enter does nothing');
});

test('reset throws the clone away and brings back the real Undo steps', () => {
  const S = grid();
  Sim.enter(S, ['values', 'notes']);
  S.values[2] = 4; S.history.push([[2, 0, 0]]);
  assert.strictEqual(Sim.reset(S), true);
  assert.deepStrictEqual(S.values, [5, 0, 0, 3]);
  assert.deepStrictEqual(S.history, [[[1, 0, 0]]]);
  assert.strictEqual(Sim.on(S), false);
  assert.strictEqual(Sim.reset(S), false);
  assert.strictEqual(S.mistakes, 1);
});

test('submit returns every change with from and to, and restores the real board for the game to apply', () => {
  const S = grid();
  Sim.enter(S, ['values', 'notes']);
  S.values[1] = 9; S.notes[1] = 0; S.values[3] = 0; S.notes[2] = 4;
  const ch = Sim.submit(S);
  assert.deepStrictEqual(ch, [
    { key: 'values', at: 1, from: 0, to: 9 }, { key: 'values', at: 3, from: 3, to: 0 },
    { key: 'notes', at: 1, from: 6, to: 0 }, { key: 'notes', at: 2, from: 0, to: 4 }]);
  assert.deepStrictEqual(S.values, [5, 0, 0, 3]);
  assert.deepStrictEqual(S.history, [[[1, 0, 0]]]);
  assert.strictEqual(Sim.on(S), false);
  assert.strictEqual(Sim.submit(S), null);
});

test('object boards: missing and null are the same empty box', () => {
  const S = { grid: { a: 1, b: 2 }, history: [] };
  Sim.enter(S, ['grid']);
  delete S.grid.a; S.grid.c = 7; S.grid.b = 2;
  assert.deepStrictEqual(Sim.changes(S), [{ key: 'grid', at: 'a', from: 1, to: null }, { key: 'grid', at: 'c', from: null, to: 7 }]);
  const L = { map: { A: null, B: 3 }, history: [] };
  Sim.enter(L, ['map']);
  L.map.A = 4; L.map.B = null;
  assert.deepStrictEqual(Sim.submit(L), [{ key: 'map', at: 'A', from: null, to: 4 }, { key: 'map', at: 'B', from: 3, to: null }]);
  assert.deepStrictEqual(L.map, { A: null, B: 3 });
});

test('nothing changed: submit returns no changes', () => {
  const S = grid();
  Sim.enter(S, ['values', 'notes']);
  assert.deepStrictEqual(Sim.submit(S), []);
});

test('a save keeps the clone: JSON round trip, then check keeps a good one', () => {
  const S = grid();
  Sim.enter(S, ['values', 'notes']);
  S.values[2] = 8;
  const back = JSON.parse(JSON.stringify(S));
  Sim.check(back, ['values', 'notes']);
  assert.strictEqual(Sim.on(back), true);
  assert.deepStrictEqual(Sim.submit(back), [{ key: 'values', at: 2, from: 0, to: 8 }]);
});

test('check drops a clone that does not fit the game', () => {
  const bad = [
    (S) => { S.sim.real.values = [1, 2]; },
    (S) => { S.sim.keys = ['values']; },
    (S) => { S.sim.history = null; },
    (S) => { S.sim.real = null; },
    (S) => { S.solved = true; }
  ];
  bad.forEach((spoil, k) => {
    const S = grid();
    Sim.enter(S, ['values', 'notes']);
    spoil(S);
    Sim.check(S, ['values', 'notes']);
    assert.strictEqual(Sim.on(S), false, 'case ' + k);
  });
  const S = grid();
  Sim.enter(S, ['values', 'notes']);
  Sim.check(S, ['values', 'notes'], (r) => r.values.every((v) => v <= 9));
  assert.strictEqual(Sim.on(S), true);
  S.sim.real.values[0] = 12;
  Sim.check(S, ['values', 'notes'], (r) => r.values.every((v) => v <= 9));
  assert.strictEqual(Sim.on(S), false, 'the game check says no');
});

// Fill notes (scope add 2026-12-29): elimination by row, column and (Sudoku) box only.
const bits = (m) => { const o = []; for (let d = 1; d <= 9; d++) if (m & (1 << d)) o.push(d); return o; };
test('fill notes: a row and a column take their digits out (no-box game, 4 x 4)', () => {
  // 1 . . .
  // . . . 2
  // . . . .
  // . 3 . .
  const v = [1, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 3, 0, 0];
  const out = Sim.fillNotes(v, new Array(16).fill(0), 4, null);
  assert.deepStrictEqual(bits(out[1]), [2, 4], 'row has 1, column has 3');
  assert.deepStrictEqual(bits(out[3]), [3, 4], 'row has 1, column has 2');
  assert.deepStrictEqual(bits(out[10]), [1, 2, 3, 4], 'empty row and column: every digit');
  assert.deepStrictEqual(bits(out[4]), [3, 4], 'row has 2, column has 1');
  assert.strictEqual(out[0], 0, 'a cell with a digit keeps its notes');
  // No box in a no-box game: cell 5 (row 1, col 1) sees 1 at cell 0 only through a box, so 1 stays.
  assert.ok(bits(out[5]).includes(1), 'no box rule without box');
});
test('fill notes: Sudoku boxes take their digits out too, and old notes are replaced', () => {
  const v = new Array(81).fill(0);
  v[0] = 5;            // row 0, col 0, box 0
  v[10] = 7;           // row 1, col 1, box 0
  v[40] = 9;           // row 4, col 4, box 4
  const notes = new Array(81).fill(0);
  notes[20] = (1 << 5) | (1 << 7);   // wrong old notes in box 0: replaced
  notes[0] = 1 << 3;                 // a filled cell keeps its notes
  const out = Sim.fillNotes(v, notes, 9, [3, 3]);
  assert.deepStrictEqual(bits(out[20]), [1, 2, 3, 4, 6, 8, 9], 'box 0 has 5 and 7');
  assert.deepStrictEqual(bits(out[4]), [1, 2, 3, 4, 6, 7, 8], 'row 0 has 5, column 4 has 9');
  assert.deepStrictEqual(bits(out[80]), [1, 2, 3, 4, 5, 6, 7, 8, 9], 'far corner: nothing seen');
  assert.deepStrictEqual(bits(out[30]), [1, 2, 3, 4, 5, 6, 7, 8], 'box 4 has 9');
  assert.strictEqual(out[0], 1 << 3);
  assert.notStrictEqual(out, notes, 'a new array');
  assert.strictEqual(notes[20], (1 << 5) | (1 << 7), 'the input is not changed');
});
test('fill notes in a clone: Submit carries them, Reset drops them', () => {
  const S = { values: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], notes: new Array(16).fill(0), history: [] };
  Sim.enter(S, ['values', 'notes']);
  S.notes = Sim.fillNotes(S.values, S.notes, 4, null);
  const ch = Sim.submit(S);
  assert.strictEqual(ch.filter((c) => c.key === 'notes').length, 15);
  assert.ok(S.notes.every((m) => m === 0), 'the real board has no notes until the game applies the change');
  Sim.enter(S, ['values', 'notes']);
  S.notes = Sim.fillNotes(S.values, S.notes, 4, null);
  Sim.reset(S);
  assert.ok(S.notes.every((m) => m === 0), 'Reset drops them');
});
