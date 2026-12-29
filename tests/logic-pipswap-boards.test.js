// Pip Swap boards (v1.264.0, offline-apps-design/new-ideas/swap-layouts/BUILD.md): one block a board rule, on small
// hand-set boards. The Turntable and the Bobbin Core turn (ps-turn.js), the Tilt Table and the Seesaw fall another way
// (ps-gravity.js), the Tape Feed slides to the shears (ps-tape.js), the Sleeve joins its edges (ps-sleeve.js), Dust
// Sheets hide squares (ps-dust.js). Then the levels that use them. Run: node --test tests/logic-pipswap-boards.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('../games/pipswap/pipswap.js');
const N = 8;
const FULL = Array(8).fill('########');
// a level def with a board rule, filled from a seed; set(S, rows of kinds) puts kinds by hand ('.' keeps the piece)
const def = (o) => Object.assign({ n: 999, name: 't', rows: FULL, goals: [{ t: 'score', n: 999999 }], m: 30, s: [1, 2], kinds: 6 }, o);
const at = (r, c) => r * N + c;
function set(S, rows) { rows.forEach((row, r) => { for (let c = 0; c < N; c++) if (row[c] !== '.' && row[c] !== ' ') S.p[at(r, c)] = +row[c]; }); }
// a board with no lines: kinds by a pattern that never makes 3
function calm(S) { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (S.mask[at(r, c)] && S.p[at(r, c)] >= 0 && !E.fixed(S.p[at(r, c)])) S.p[at(r, c)] = (r + 2 * c) % 5; }
function noRuns(S) { calm(S); assert.equal(E.runs(S).length, 0, 'the test board has no lines'); }

test('turntable: every 3rd move the whole tin turns a quarter right, felt with it; shape looks the same', () => {
  const S = E.start(def({ spin: { every: 3 }, rows: ['########', 'f#######'].concat(Array(6).fill('########')), goals: [{ t: 'felt' }] }), 5);
  assert.deepEqual(S.spin, { every: 3, n: 0 });
  assert.equal(E.spinIn(S), 3);
  S.used = 2; S.p[at(0, 0)] = 0; S.p[at(0, 1)] = 1;
  const before = S.p.slice(), felt = S.felt.slice();
  E.permute(S, E.spinMap, ['p', 'felt']);
  // (r, c) goes to (c, 7 - r)
  assert.equal(S.p[at(0, 7)], before[at(0, 0)]); assert.equal(S.p[at(1, 7)], before[at(0, 1)]);
  assert.equal(S.felt[at(0, 6)], felt[at(1, 0)]);
  // four turns: back where it was
  E.permute(S, E.spinMap, ['p', 'felt']); E.permute(S, E.spinMap, ['p', 'felt']); E.permute(S, E.spinMap, ['p', 'felt']);
  assert.deepEqual(S.p, before);
  // through a move: the 3rd move makes a spin step
  const S2 = E.start(def({ spin: { every: 3 } }), 9);
  let spins = 0;
  for (let k = 0; k < 3; k++) { const m = E.legalMoves(S2)[0]; const o = E.move(S2, m[0], m[1]); spins += o.steps.filter((s) => s.type === 'spin').length; if (k < 2) assert.equal(spins, 0); }
  assert.equal(spins, 1); assert.equal(S2.spin.n, 1); assert.equal(E.spinIn(S2), 3);
});

test('core: the middle 3 x 3 turns after every move with its knots; felt stays; the stitch makes the thread wait', () => {
  const S = E.start(def({ core: { at: [2, 2], n: 3 }, rows: ['########', '########', '##K#####', '########', '########', '########', '########', '########'], goals: [{ t: 'knot' }] }), 3);
  const kn = S.p[at(2, 2)];
  assert.ok(E.knotted(kn));
  const to = E.coreTo(S.core);
  assert.equal(to[at(2, 2)], at(2, 4)); assert.equal(to[at(3, 3)], at(3, 3)); assert.equal(to[at(4, 2)], at(2, 2)); assert.equal(to[at(0, 0)], -1);
  const m = E.legalMoves(S).find((x) => !E.inCore(S, x[0]) && !E.inCore(S, x[1]));
  const o = E.move(S, m[0], m[1]);
  assert.ok(o.steps.some((s) => s.type === 'core'), 'a core step');
  assert.equal(S.core.turns, 1);
  assert.equal(S.felt[at(2, 2)], 1, 'felt stays put');
  const cs = o.steps.find((s) => s.type === 'core');
  assert.equal(cs.board.p[at(2, 4)], kn, 'the knot rode to (2, 4)');
  // the stitch: odd turns stand it up
  assert.equal(E.threadWait(S, at(3, 3)), true); assert.equal(E.threadWait(S, at(0, 0)), false);
  S.core.turns = 2; assert.equal(E.threadWait(S, at(3, 3)), false);
});

test('tilt: buttons fall the way the arrow points, new ones come from the far edge, thimbles leave by the down edge', () => {
  const S = E.start(def({ tilt: { dir: 1, every: 3 } }), 4);
  assert.deepEqual(E.grav(S, 0), [0, -1]);
  // exits: the left column
  assert.deepEqual(E.exits(S).sort((a, b) => a - b), [0, 8, 16, 24, 32, 40, 48, 56]);
  // clear (3, 0..2): the row slides left, three new ones come in at the right
  const row = [3, 4, 5, 6, 7].map((c) => S.p[at(3, c)]);
  [0, 1, 2].forEach((c) => { S.p[at(3, c)] = -1; });
  const ev = E.fall(S);
  assert.deepEqual([0, 1, 2, 3, 4].map((c) => S.p[at(3, c)]), row, 'the row fell left');
  assert.equal(ev.spawns.length, 3); ev.spawns.forEach((sp) => { assert.equal(Math.floor(sp.i / N), 3); assert.deepEqual(sp.g, [0, -1]); });
  assert.ok(ev.spawns.every((sp) => sp.path[0] === at(3, 7)), 'they come in at the right edge');
  // the arrow turns every 3 moves: left, up, right, down
  const S2 = E.start(def({ tilt: { dir: 0, every: 3 } }), 8);
  const dirs = [];
  for (let k = 0; k < 12 && !S2.over; k++) { const m = E.legalMoves(S2)[0]; E.move(S2, m[0], m[1]); if (k % 3 === 2) dirs.push(S2.tilt.dir); }
  assert.deepEqual(dirs, [1, 2, 3, 0]);
  // a thimble on the down edge leaves
  const S3 = E.start(def({ tilt: { dir: 3, every: 3 }, goals: [{ t: 'thimble', n: 1 }] }), 2);
  S3.p[at(5, 6)] = E.THIMBLE; S3.p[at(5, 7)] = -1; E.settle(S3, []);
  assert.equal(S3.goals[0].got, 1, 'the thimble fell right and left the board');
});

test('seesaw: the left half falls down, the right half falls up; lines still cross the seam', () => {
  const S = E.start(def({ seam: 4 }), 6);
  assert.deepEqual(E.grav(S, at(0, 0)), [1, 0]); assert.deepEqual(E.grav(S, at(0, 5)), [-1, 0]);
  const colL = [0, 1, 2, 3].map((r) => S.p[at(r, 1)]), colR = [4, 5, 6, 7].map((r) => S.p[at(r, 6)]);
  [4, 5, 6].forEach((r) => { S.p[at(r, 1)] = -1; }); [1, 2, 3].forEach((r) => { S.p[at(r, 6)] = -1; });
  const ev = E.fall(S);
  assert.deepEqual([3, 4, 5, 6].map((r) => S.p[at(r, 1)]), colL, 'left: fell down');
  assert.deepEqual([1, 2, 3, 4].map((r) => S.p[at(r, 6)]), colR, 'right: fell up');
  assert.ok(ev.spawns.some((sp) => sp.path[0] === at(7, 6)), 'right: new ones from the bottom');
  assert.ok(ev.spawns.some((sp) => sp.path[0] === at(0, 1)), 'left: new ones from the top');
  assert.ok(ev.moves.every((m) => (m[0] % N < 4) === (m[1] % N < 4)), 'nothing crosses the seam');
  noRuns(S);
  S.p[at(2, 3)] = S.p[at(2, 4)] = S.p[at(2, 5)] = 5;
  assert.ok(E.runs(S).some((x) => x.cells.includes(at(2, 3)) && x.cells.includes(at(2, 4))), 'a line across the seam');
  // exits: bottom on the left, top on the right
  const ex = E.exits(S);
  assert.ok(ex.includes(at(7, 0)) && ex.includes(at(0, 7)) && !ex.includes(at(7, 7)));
});

test('tape: the row slides right each move; the end goes to the shears and counts; a new button comes in on the left', () => {
  const S = E.start(def({ tape: { row: 4 }, rows: ['########', '########', '########', '########', 'kk##k#k#', '########', '########', '########'], goals: [{ t: 'knot' }] }), 7);
  assert.equal(S.goals[0].n, 4);
  const row = S.p.slice(at(4, 0), at(4, 8));
  S.p[at(4, 7)] = E.KNOT + 2;
  const ev = E.tapeSlide(S);
  assert.equal(ev.cut, at(4, 7)); assert.equal(S.goals[0].got, 1, 'a knot cut at the shears');
  assert.deepEqual(S.p.slice(at(4, 1), at(4, 8)), row.slice(0, 7), 'every piece one square right');
  assert.ok(S.p[at(4, 0)] >= 0 && S.p[at(4, 0)] < 6, 'a new plain button on the left');
  // through a move
  const m = E.legalMoves(S).find((x) => Math.floor(x[0] / N) !== 4 && Math.floor(x[1] / N) !== 4);
  const o = E.move(S, m[0], m[1]);
  assert.ok(o.steps.some((s) => s.type === 'tape'));
  // a bobbin at the shears is cut free
  const S2 = E.start(def({ tape: { row: 0 }, rows: ['#######b'].concat(Array(7).fill('########')), goals: [{ t: 'bobbin', n: 1 }] }), 1);
  E.tapeSlide(S2); assert.equal(S2.goals[0].got, 1);
});

test('sleeve: column 8 and column 1 join: swaps, lines and neighbours go round', () => {
  const S = E.start(def({ wrap: 1 }), 11);
  noRuns(S);
  assert.ok(E.adjacent(at(2, 7), at(2, 0), S) && !E.adjacent(at(2, 7), at(2, 0)) && !E.adjacent(at(2, 7), at(3, 0), S));
  assert.ok(E.nbrs(S, at(2, 0)).includes(at(2, 7)));
  S.p[at(5, 6)] = S.p[at(5, 7)] = S.p[at(5, 0)] = 3;
  const rs = E.runs(S);
  assert.equal(rs.length, 1); assert.deepEqual(rs[0].cells, [at(5, 6), at(5, 7), at(5, 0)]);
  // a swap across the join that makes a line is legal and is in the bot's list
  calm(S); S.p[at(1, 6)] = S.p[at(1, 7)] = 4; S.p[at(0, 0)] = 4;
  assert.equal(E.canSwap(S, at(0, 0), at(1, 0)), true);
  calm(S); S.p[at(1, 5)] = S.p[at(1, 6)] = 4; S.p[at(1, 0)] = 4; S.p[at(1, 7)] = 1;
  assert.ok(E.canSwap(S, at(1, 7), at(1, 0)), 'swap across the join');
  assert.ok(E.legalMoves(S).some((m) => m[0] === at(1, 7) && m[1] === at(1, 0)));
  const o = E.move(S, at(1, 7), at(1, 0));
  assert.ok(o.ok && o.steps.some((s) => s.type === 'clear'));
  // a whole row of one kind is one plain line
  calm(S); for (let c = 0; c < N; c++) S.p[at(6, c)] = 5;
  assert.equal(E.runs(S).filter((x) => x.h).length, 1);
});

test('dust: sheets hide squares; no swap, line or fall there; a match next to one or a blast lifts it; then a trunk can open', () => {
  const S = E.start(def({ sheets: [[3, 3], [4, 4]], rows: ['########', '########', '########', '########', '####0###', '########', '########', '########'], goals: [{ t: 'trunk' }, { t: 'sheet' }] }), 13);
  assert.equal(S.goals[1].n, 2); assert.equal(E.sheets(S), 2);
  assert.equal(E.canSwap(S, at(3, 3), at(3, 4)), false);
  noRuns(S);
  // a hidden button does not make a line
  S.p[at(3, 1)] = S.p[at(3, 2)] = 2; S.p[at(3, 3)] = 2;
  assert.equal(E.runs(S).length, 0);
  // nothing falls through a sheet
  const v = S.p[at(3, 3)]; S.p[at(4, 3)] = -1; E.fall(S); assert.equal(S.p[at(3, 3)], v);
  // a match next to (3, 3) lifts it and does nothing else
  noRuns(S); S.p[at(2, 2)] = S.p[at(2, 3)] = S.p[at(2, 4)] = 1;
  const ev = E.resolve(S, [], 1, [], null);
  assert.equal(S.sheet[at(3, 3)], 0); assert.equal(S.goals[1].got, 1);
  // a blast on the sheet over the trunk lifts the sheet only; the trunk is still shut
  const st = []; S.p[at(4, 5)] = E.make(0, E.ZH); noRuns(S); S.p[at(4, 5)] = E.make(0, E.ZH);
  E.resolve(S, st, 1, [], [at(4, 5)]);
  assert.equal(S.sheet[at(4, 4)], 0, 'the Zip lifted the sheet'); assert.equal(S.goals[1].got, 2);
  assert.equal(S.trunk[at(4, 4)], 1, 'the trunk under it waits for the next hit');
  void ev;
});

// ---- the levels that use them ----
const has = (lv) => lv.spin || lv.core || lv.tilt || lv.seam || lv.tape || lv.wrap || lv.sheets || lv.lay;
test('board levels: each new board is in the game, introduced with a tip, and its shape fits its rule', () => {
  const B = { spin: 0, core: 0, tilt: 0, seam: 0, tape: 0, wrap: 0, sheets: 0, shape: 0 };
  const first = {};
  for (const lv of E.LEVELS) {
    if (!has(lv)) continue;
    const L = E.parse(lv);
    ['spin', 'core', 'tilt', 'seam', 'tape', 'wrap', 'sheets'].forEach((k) => { if (lv[k]) { B[k]++; if (!(k in first)) first[k] = lv; } });
    if (lv.lay === 'shape') B.shape++;
    assert.ok(typeof lv.lay === 'string', lv.n + ': a changed level names its board (lay), so an old game in play on it is dropped');
    if (lv.spin) {
      for (let i = 0; i < 64; i++) assert.equal(L.mask[E.spinMap[i]], L.mask[i], lv.n + ': the turntable shape looks the same after a turn');
      assert.ok(!lv.eyes && !lv.thread && !lv.belt && !lv.lid, lv.n + ': nothing on the turntable that keeps its squares');
    }
    if (lv.core) { const c = lv.core; for (let r = c.at[0]; r < c.at[0] + 3; r++) for (let q = c.at[1]; q < c.at[1] + 3; q++) assert.ok(L.mask[r * 8 + q], lv.n + ': the core is all squares'); }
    if (lv.tilt || lv.seam) assert.ok(!lv.eyes, lv.n + ': no eyes on a board that falls another way');
    if (lv.wrap) assert.ok(L.mask.every((m, i) => i % 8 !== 0 || m === L.mask[i + 7]), lv.n + ': both edges of the sleeve match');
  }
  for (const k in B) assert.ok(B[k] >= 1, 'board ' + k + ' is used');
  for (const k in first) assert.ok(first[k].tip, first[k].n + ': the first ' + k + ' level has a tip');
  // the first five levels of World 1 stay plain
  E.LEVELS.slice(0, 5).forEach((lv) => assert.ok(!has(lv), lv.n + ': World 1 starts plain'));
});

test('board levels: an old game in play on a changed level is dropped; stars by id stay', () => {
  const lv = E.LEVELS.find((l) => l.lay);
  const old = E.start(Object.assign({}, lv, { lay: undefined, spin: undefined, core: undefined, tilt: undefined, seam: undefined, tape: undefined, wrap: undefined, sheets: undefined }), 5);
  delete old.lay;
  const sv = E.readSave({ v: 2, best: { [lv.n]: { st: 3, sc: 100 } }, open: {}, cur: old });
  assert.equal(sv.cur, null);
  assert.equal(sv.best[lv.n].st, 3);
  const now = E.start(lv, 5);
  assert.equal(E.readSave({ v: 2, best: {}, open: {}, cur: now }).cur.id, lv.n, 'a game on the new board resumes');
});

// tools/pipswap-boards-sim.js tunes these for the casual bot (a first-time player): a level 70-90%, a boss 40-70%.
test('board levels: the casual bot wins each in its band (60 runs: a level 55-100%, a boss 25-85%)', () => {
  for (const lv of E.LEVELS.filter((l) => l.lay)) {
    let won = 0;
    for (let s = 1; s <= 60; s++) if (E.botRun(lv, 31337 + s * 131, { human: 'casual' }).won) won++;
    const lo = lv.boss ? 0.25 : 0.55, hi = lv.boss ? 0.85 : 1;
    assert.ok(won / 60 >= lo && won / 60 <= hi, `level ${lv.n}: casual bot won ${won} of 60`);
  }
});
