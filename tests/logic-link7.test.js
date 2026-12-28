// Linked games Phase 7 (v1.233.0, js/collect-data.js, js/link-collect.js, js/mode-gate.js, games/sudoku/sudoku-cross.js,
// games/nonogram/pip-pack.js; offline-apps-design/linked-games/phase7/NOTES.md): the 3 gated modes (Chess Shuffled start,
// Sudoku Cross, Nonogram Pip pack): own routes from each game's own record (old progress counts, Linked games off still
// opens), link routes (Futoshiki 7 x 7, Passport stamps), Pennies, Claim; never a Try; Cross codes, solver, generator and
// units; the Pip pack pictures (line logic solves each, clues fit) and P codes; N codes and old Sudoku codes unchanged.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/link.js');
const C = require('../js/collect-data.js');
require('../js/collect-art.js');
require('../js/collect-art7.js');
const A = globalThis.OGCollectArt;
const Su = require('../games/sudoku/sudoku.js');
const X = require('../games/sudoku/sudoku-cross.js');
const N = require('../games/nonogram/nonogram.js');
require('../games/nonogram/pictures.js');
require('../games/nonogram/pip-pack.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const AT = new Date(2026, 11, 28, 10);
const ids = C.GATED.slice(0, 3);   // the Phase 7 three (v1.234.0 Phase 7.1 adds 3 more: tests/logic-link71.test.js)

test('data: 3 gated modes, each with an own route in its own game, a price, art; never a Try kind', () => {
  assert.deepStrictEqual(ids, ['chess.mode.shuffled', 'sudoku.mode.cross', 'nonogram.mode.pip']);
  ids.forEach((id) => {
    const it = C.ITEMS.find((x) => x.id === id);
    assert.ok(it, id);
    assert.strictEqual(it.game, id.split('.')[0]);
    assert.ok(it.routes.some((r) => r.own), id + ' own route');
    assert.ok(it.price > 0, id + ' price');
    assert.ok(A.of(id).startsWith('<svg') && A.of(id).indexOf('#2f63b3') > 0, id + ' art');
  });
  assert.ok(C.TRY_KINDS.indexOf('mode') < 0);
  assert.strictEqual(L.tryLook(mem(), 'sudoku.mode.cross', AT).why, 'kind');
  assert.ok(!C.SETS.some((s) => (s.items || []).some((i) => ids.indexOf(i) >= 0)), 'no set holds a mode');
});

test('fresh save: all 3 locked with their tasks; items are kind mode, not early', () => {
  const st = mem();
  ids.forEach((id) => { const x = L.itemOf(st, id); assert.ok(!x.open && !x.ready && !x.early, id); assert.strictEqual(x.kind, 'mode'); });
  assert.strictEqual(L.itemOf(st, 'chess.mode.shuffled').task, 'Win 5 games vs the computer');
  assert.ok(L.modesOf(st).every((m) => m.early));
});

test('own routes read old progress and work with Linked games off', () => {
  const stats = { games: { chess: { sums: { easy: 3, medium: 1, hard: 1 } }, nonogram: { won: 30 }, sudoku: { sums: { top: 5 } } } };
  [1, 0].forEach((on) => {
    const st = mem({ 'og.link.v1': { v: 1, on }, 'og.stats.v1': stats });
    ids.forEach((id) => { const x = L.itemOf(st, id); assert.ok(x.open && x.ready, id + ' on=' + on); });
    assert.strictEqual(L.claimItem(st, 'chess.mode.shuffled', AT).ok, true, 'own-route claim with on=' + on);
    assert.ok(L.itemOf(st, 'chess.mode.shuffled').own);
  });
  const four = mem({ 'og.stats.v1': { games: { chess: { sums: { easy: 2, two: 9, hard: 2 } } } } });
  const c = L.itemOf(four, 'chess.mode.shuffled');
  assert.deepStrictEqual([c.open, c.have, c.need], [false, 4, 5], 'two-player games never count');
});

test('Sudoku Cross: sums.top counts; an old Expert+ best counts 1; Futoshiki 7 x 7 is a link route (on only)', () => {
  const old = mem({ 'og.stats.v1': { games: { sudoku: { best: { 'master-assist': { timeMs: 9 } } } } } });
  assert.deepStrictEqual([L.itemOf(old, 'sudoku.mode.cross').have, L.itemOf(old, 'sudoku.mode.cross').need], [1, 5]);
  const top3 = mem({ 'og.stats.v1': { games: { sudoku: { sums: { top: 3 }, best: { expert: { timeMs: 1 } } } } } });
  assert.strictEqual(L.itemOf(top3, 'sudoku.mode.cross').have, 3);
  const futo = { games: { futoshiki: { best: { 's7-h': { timeMs: 5 } } } } };
  const on = mem({ 'og.link.v1': { v: 1, on: 1 }, 'og.stats.v1': futo }), off = mem({ 'og.link.v1': { v: 1, on: 0 }, 'og.stats.v1': futo });
  const x = L.itemOf(on, 'sudoku.mode.cross');
  assert.ok(x.ready && !x.open, 'a link route makes it Ready, not open');
  assert.ok(!L.itemOf(off, 'sudoku.mode.cross').ready, 'off pauses the link route');
  assert.strictEqual(L.claimItem(on, 'sudoku.mode.cross', AT).ok, true);
  assert.ok(L.itemOf(on, 'sudoku.mode.cross').open);
  assert.ok(L.lookOpen(on, 'sudoku.mode.cross'), 'the game reads it open');
});

test('Futoshiki 7 x 7 win records the link fact; other sizes do not', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1 } });
  L.note(st, 'futoshiki', { result: 'win', level: 's5', timeMs: 9 }, AT);
  assert.ok(!L.read(st).cf['futo.7']);
  L.note(st, 'futoshiki', { result: 'win', level: 's7', timeMs: 9 }, AT);
  assert.ok(L.read(st).cf['futo.7']);
  assert.ok(L.itemOf(st, 'sudoku.mode.cross').ready);
});

test('Pip pack: 10 Passport stamps is a link route; Pennies buy it sooner (on only)', () => {
  const stamps = {}; ['chess', 'xiangqi', 'gomoku', 'mancala', 'klondike', 'golf', 'spider', 'word', 'sudoku', 'nonogram'].forEach((g) => { stamps[g] = '2026-12-20'; });
  const st = mem({ 'og.link.v1': { v: 1, on: 1, stamps } });
  const x = L.itemOf(st, 'nonogram.mode.pip');
  assert.ok(x.ready && !x.open && x.routes[1].met, 'stamps route met');
  const rich = mem({ 'og.link.v1': { v: 1, on: 1, coins: 40, day: '2026-12-28', hi: '2026-12-28' } });
  assert.ok(L.itemOf(rich, 'nonogram.mode.pip').canBuy);
  assert.strictEqual(L.buyItem(rich, 'nonogram.mode.pip', AT).ok, true);
  assert.ok(L.lookOpen(rich, 'nonogram.mode.pip'));
  assert.strictEqual(L.read(rich).coins, 15);
  const offRich = mem({ 'og.link.v1': { v: 1, on: 0, coins: 40 } });
  assert.strictEqual(L.buyItem(offRich, 'chess.mode.shuffled', AT).why, 'off');
});

test('a mode never changes what a Stats.record pays', () => {
  const rec = { result: 'win', level: 'medium', extra: { medium: true } };
  const pay = (st) => { const r = L.note(st, 'chess', rec, AT); return [r && r.coins, L.read(st).coins]; };
  const a = mem({ 'og.link.v1': { v: 1, on: 1 } }), b = mem({ 'og.link.v1': { v: 1, on: 1, own: { 'chess.mode.shuffled': '2026-12-27', 'sudoku.mode.cross': '2026-12-27' } } });
  assert.deepStrictEqual(pay(a), pay(b));
});

test('Cross: codes, one answer with the diagonals, the same puzzle for a code, pinned', () => {
  assert.deepStrictEqual(X.parseCode('c 42'), { difficulty: 'cross', seed: 42, code: 'C-00042' });
  assert.strictEqual(X.parseCode('M-42'), null);
  assert.strictEqual(Su.parseCode('C-42'), null, 'old parser never reads a C code');
  for (let s = 0; s < 12; s++) {
    const g = X.fromCode(X.formatCode(s * 7919));
    assert.ok(X.isValidSolution(g.solution), 'solution obeys the diagonals');
    assert.strictEqual(X.countX(g.puzzle, 2), 1, 'one answer');
    assert.ok(g.clues >= X.GIVENS && g.clues <= 34, 'givens ' + g.clues);
    g.puzzle.forEach((v, i) => { if (v) assert.strictEqual(v, g.solution[i]); });
    assert.deepStrictEqual(X.fromCode(g.code).puzzle, g.puzzle, 'same code, same puzzle');
  }
  assert.strictEqual(X.randomCode(() => 0.5), 'C-50000');
});
test('Cross pins (shared codes must never change)', () => {
  assert.strictEqual(X.fromCode('C-00000').puzzle.join(''), '005004601069000000324016000050000009000090035032000000207000308500609000040008002');
  assert.strictEqual(X.fromCode('C-03331').puzzle.join(''), '000500203000010005002009081430000010007163540000000008000800057070050030000370100');
});

test('Cross units: diagonals count for done and the Assist wash', () => {
  const g = X.fromCode('C-00007'), v = g.solution.slice();
  v[40] = 0;   // the centre is on both diagonals
  assert.ok(!X.completedUnits(v, g.solution, 0).some((u) => u.kind === 'diag'));
  v[40] = g.solution[40];
  assert.strictEqual(X.completedUnits(v, g.solution, 40).filter((u) => u.kind === 'diag').length, 2);
  const p = g.puzzle.slice(), d = g.solution[0], sh = X.assistShade(p.map((x, i) => (i === 0 ? d : x)), g.solution, d);
  X.D1.forEach((i) => assert.ok(sh.zone[i], 'diag cell ' + i + ' washed'));
  assert.ok(X.onDiag(8) && X.onDiag(72) && !X.onDiag(1));
});

test('Pip pack: 10 pictures, line logic solves each, clues fit at 320, P codes; N codes unchanged', () => {
  assert.deepStrictEqual(N.packOf().map((p) => p.size), [10, 10, 10, 10, 10, 10, 15, 15, 15, 15]);
  N.packOf().forEach((p) => {
    assert.ok(N.lineSolvable(p.grid, p.size), p.title + ' solves by line logic');
    const cl = N.clues(p.grid, p.size);
    assert.ok(Math.max(...cl.rows.map((x) => x.length)) <= N.MAX_RUNS[p.size], p.title + ' row clues fit');
    const f = p.grid.filter(Boolean).length / p.grid.length;
    assert.ok(f > 0.3 && f < 0.75, p.title + ' fill ' + f);
  });
  const c = N.fromCode('p10 1');
  assert.deepStrictEqual([c.code, c.kind, c.title], ['P10-0001', 'P', 'Pip']);
  assert.strictEqual(N.parseCode('P10-0007'), null);
  assert.strictEqual(N.fromCode('P15-0004').title, 'Pip Town house');
  assert.strictEqual(N.listOf(10).length, 40, 'the 10 x 10 list keeps its 40');
  assert.strictEqual(N.fromCode('N10-0001').title, N.listOf(10)[0].title);
  assert.ok(N.dailyCode(10, new Date(2026, 11, 28)).startsWith('N10-'), 'the daily never picks the pack');
});

test('Phase 7 files stay under the size cap', () => {
  const fs = require('fs'), path = require('path');
  ['js/mode-gate.js', 'js/collect-art7.js', 'games/sudoku/sudoku-cross.js', 'games/sudoku/sudoku-ui.js', 'games/nonogram/nonogram-ui.js', 'games/chess/chess-ui.js', 'js/collect-ui.js', 'js/link-collect.js']
    .forEach((f) => assert.ok(fs.statSync(path.join(__dirname, '..', f)).size < 40 * 1024, f));
});
