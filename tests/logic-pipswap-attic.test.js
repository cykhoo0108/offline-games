// Pip Swap World 8 The Attic Trunk (v1.238.0, Linked games Phase 7.2; offline-apps-design/linked-games/phase7-2/attic/):
// trunks (ps-attic.js) open to a match of their own colour next to them or a blast, never to another colour; they count
// for the trunk goal, never for lint; the bot's look-ahead leaves the game alone; a lid holds them. World 8 opens by a
// World 7 boss (its gate), not by level 10; its ids do not move any old id. Run: node --test tests/logic-pipswap-attic.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('../games/pipswap/pipswap.js');
const LINES = require('./data/pipswap-boss-lines.json');
const at = (r, c) => r * 8 + c;
const PLAIN = ['########', '########', '########', '########', '########', '########', '########', '########'];
function board(rows, extra) {
  const S = E.start(Object.assign({ n: 901, rows, goals: [{ t: 'trunk' }, { t: 'score', n: 1e9 }], m: 30, s: [1, 2] }, extra || {}), 5);
  // a calm board: no line anywhere (k = 2r + c mod 6 never repeats 3 in a row or column); trunks stay empty
  for (let i = 0; i < 64; i++) if (S.p[i] >= 0) S.p[i] = (2 * Math.floor(i / 8) + (i % 8)) % 6;
  return S;
}
const clears = (o) => o.steps.filter((s) => s.type === 'clear');

test('trunks: parsed from 0-5, 1 layer of lint under the hood, the goal counts them, a lint goal does not', () => {
  const S = E.start({ n: 902, rows: ['########', '###0####', '###5####', '########', '#l######', '########', '########', '########'], goals: [{ t: 'trunk' }, { t: 'lint' }], m: 20, s: [1, 2] }, 3);
  assert.deepEqual(E.trunks(S), [[at(1, 3), 0], [at(2, 3), 5]]);
  assert.equal(S.goals[0].n, 2); assert.equal(S.goals[1].n, 1, 'the lint goal counts only real lint');
  assert.equal(S.lint[at(1, 3)], 1); assert.equal(S.p[at(1, 3)], E.EMPTY);
  assert.ok(E.CH.test('012345#.') && !E.CH.test('######6#'));
});

test('trunks: a match of the trunk\u2019s colour next to it opens it; another colour does not', () => {
  // red trunk at (3, 3); make a line of 3 under it in row 4 (cols 2-4)
  for (const k of [0, 1]) {
    const S = board(['########', '########', '########', '###0####', '########', '########', '########', '########']);
    S.p[at(4, 2)] = k; S.p[at(4, 3)] = k; S.p[at(5, 4)] = k; S.p[at(4, 4)] = 4; S.p[at(4, 5)] = 2; S.p[at(5, 3)] = 3; S.p[at(5, 5)] = 1; S.p[at(6, 4)] = 3;
    assert.equal(E.hasRuns(S), false);
    const o = E.move(S, at(5, 4), at(4, 4));
    assert.equal(o.ok, true);
    const c = clears(o)[0];
    assert.ok(c.cleared.includes(at(4, 3)), 'the line under the trunk cleared');
    if (k === 0) { assert.deepEqual(c.trunk, [at(3, 3)], 'red opens the red trunk'); assert.equal(S.goals[0].got, 1); assert.equal(S.trunk[at(3, 3)], 0); assert.ok(S.p[at(3, 3)] >= 0, 'its square filled'); assert.equal(S.over, null); }
    else { assert.ok(!c.trunk, 'yellow leaves it shut'); assert.equal(S.goals[0].got, 0); assert.equal(S.trunk[at(3, 3)], 1); assert.equal(S.lint[at(3, 3)], 1); }
    assert.equal(c.lint.length, 0, 'a trunk is never lint');
  }
});

test('trunks: any blast opens them, any colour (a row Zip swiped onto their row)', () => {
  const S = board(['########', '########', '########', '########', '#12#345#', '########', '########', '########']);
  S.p[at(3, 3)] = E.make(1, E.ZH);
  const o = E.move(S, at(3, 3), at(4, 3));
  assert.equal(o.ok, true);
  assert.equal(clears(o)[0].trunk.length, 5); assert.equal(S.goals[0].got, 5); assert.equal(E.trunks(S).length, 0);
});

test('trunks: the bot\u2019s look-ahead and the hint never change the game; a step board carries the trunks', () => {
  const S = E.start(E.level(158), 11), before = JSON.stringify(S.trunk);
  for (let k = 0; k < 5; k++) E.hint(S);
  assert.equal(JSON.stringify(S.trunk), before);
  const m = E.hint(S), o = E.move(S, m[0], m[1]);
  o.steps.filter((s) => s.board).forEach((s) => assert.ok(Array.isArray(s.board.trunk) && s.board.trunk.length === 64));
});

test('trunks: under a glass lid they stay shut until the lid lifts; Boss 1 The Locked Trunk\u2019s line wins', () => {
  const S = board(['########', '########', '########', '########', '#12#345#', '########', '########', '########'], { lid: [{ at: [4, 0, 7, 7], key: [0, 0] }], goals: [{ t: 'score', n: 1e9 }, { t: 'trunk' }] });
  S.p[at(3, 3)] = E.make(1, E.ZH);
  E.move(S, at(3, 3), at(4, 3));
  assert.equal(E.trunks(S).length, 5, 'the Zip hit them under the lid: all still shut');
  const lv = E.level(175), B = E.start(lv, 1);
  E.trunks(B).forEach(([i]) => assert.ok(B.lid[i], 'every trunk of Boss 1 is under the lid'));
  const T = E.start(lv, 31337);
  LINES[175].forEach((mv) => E.move(T, mv[0], mv[1]));
  assert.equal(T.over, 'won'); assert.equal(E.trunks(T).length, 0);
});

test('World 8: ids 155-176 after every old id, labels 141-160 and Boss 1, 2; 10 easy with a tip first, bosses last', () => {
  const W = E.WORLDS[7];
  assert.equal(E.WORLDS.length, 8); assert.equal(W.name, 'The Attic Trunk'); assert.equal(W.gate, 'pipswap.map.attic');
  assert.deepEqual(W.ids, Array.from({ length: 22 }, (_, k) => 155 + k));
  assert.deepEqual(E.WORLDS[6].boss, [153, 154], 'js/link-collect.js swapBoss(7) reads 153 and 154');
  assert.equal(E.label(155), '141'); assert.equal(E.label(174), '160'); assert.equal(E.label(175), 'Boss 1'); assert.equal(E.label(176), 'Boss 2');
  assert.ok(E.level(155).tip && /trunk/i.test(E.level(155).tip));
  W.ids.forEach((n) => assert.ok(E.level(n).goals.some((g) => g.t === 'trunk'), n + ': every World 8 level has trunks'));
  assert.ok(LINES[175] && LINES[176], 'both bosses have a proved line');
});

test('World 8 gate: shut with all of World 7 but its bosses; open once a World 7 boss is won; E.gateOpen can add the Passport', () => {
  const won = (ids) => { const b = {}; ids.forEach((n) => { b[n] = { st: 1, sc: 1 }; }); return { best: b, open: {} }; };
  const W7 = E.WORLDS[6], W8 = E.WORLDS[7];
  let sv = won(W7.main);
  assert.equal(E.worldOpen(sv, 7), false, 'level 10 (and all 20) of World 7 do not open World 8');
  assert.equal(E.levelOpen(sv, 155), false);
  assert.equal(E.after(sv, W7.ids[19]), W7.boss[0], 'after 140: Boss 1 of World 7');
  sv = won(W7.main.concat([154]));
  assert.equal(E.worldOpen(sv, 7), true, 'World 7 Boss 2 won: open');
  assert.equal(E.levelOpen(sv, 155), true); assert.equal(E.levelOpen(sv, 156), false);
  assert.equal(E.after(sv, 154), 153, 'after Boss 2: Boss 1 still to play');
  sv.best[153] = { st: 1, sc: 1 };
  assert.equal(E.after(sv, 153), 155, 'both bosses: on to World 8');
  // the page's Passport claim (js/mode-gate.js) through E.gateOpen
  const keep = E.gateOpen;
  try { E.gateOpen = () => true; assert.equal(E.worldOpen(won([]), 7), true); } finally { E.gateOpen = keep; }
  assert.equal(E.worldOpen(won([]), 7), false);
  // a save keeps World 8 stars by id
  const r = E.readSave(JSON.stringify({ v: 2, best: { 155: { st: 3, sc: 900, lf: 4 }, 176: { st: 1, sc: 10 } }, open: { 156: 1 } }));
  assert.equal(r.best[155].st, 3); assert.equal(r.best[176].st, 1); assert.equal(r.open[156], 1);
  assert.equal(E.levelOpen(r, 156), true, 'a level a save had open stays open');
  assert.equal(E.worldOpen(r, 7), true, 'a World 8 level won keeps the world open (Linked games off later)');
});

test('World 8: the casual bot wins every level sometimes and no level is a gift (20 seeds a level, the seeds of tools/pipswap-attic-sim.js)', () => {
  for (const n of E.WORLDS[7].ids) {
    const lv = E.level(n); let w = 0;
    for (let s = 1; s <= 20; s++) if (E.botRun(lv, lv.boss ? s * 7919 : 31337 + s * 131 + n * 7, { human: 'casual' }).won) w++;
    if (lv.lay) continue;   // v1.264.0 a level on a new board has its casual band in tests/logic-pipswap-boards.test.js
    assert.ok(lv.boss ? w <= 6 : w >= 1 && w <= 19, n + ': casual bot won ' + w + ' of 20');
  }
});
