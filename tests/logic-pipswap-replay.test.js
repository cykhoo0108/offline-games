// Pip Swap Replay new boards (v1.268.1): E.replayNew clears best for the 20 levels v1.264.0 put on a new board, and
// nothing else: every level and world open before stays open, other stars, days, items, map, tries and the game in play
// stay; sv.was keeps the Passport Collection's boss routes met (js/link-collect.js swapOf), and a win again pays no
// milestone twice (js/link.js marks). Run: node --test tests/logic-pipswap-replay.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../games/pipswap/pipswap.js');
const L = require('../js/link.js');
require('../js/link-collect.js');

const IDS = [11, 18, 141, 32, 143, 51, 53, 58, 70, 76, 148, 92, 149, 115, 118, 132, 135, 166, 171, 176];
function mem(init) {
  const d = {}; Object.keys(init || {}).forEach((k) => { d[k] = JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
// A player who won every level of worlds 1-8 that is not a boss 2, plus a few boss 2s.
function bigSave() {
  const sv = E.blankSave();
  E.WORLDS.forEach((W) => W.ids.forEach((n, j) => { if (j !== 21 || n === 148 || n === 176) sv.best[n] = { st: 1 + (n % 3), sc: 100 * n, lf: 2 }; }));
  sv.days['2026-12-28'] = { st: 3, sc: 900 }; sv.items = { snap: 2, spool: 1 }; sv.tries = 7; sv.hint = false; sv.bt = { 141: 3 };
  sv.map = { at: { 0: 11, 3: 76 }, gate: { 0: 1, 4: 1 } };
  return E.readSave(JSON.stringify(sv));
}
const openSet = (sv) => E.WORLDS.flatMap((W) => W.ids.filter((n) => E.levelOpen(sv, n)));

test('replay: the list is the 20 levels v1.264.0 put on a new board (each has lay)', () => {
  assert.deepEqual(E.REPLAY, IDS);
  assert.deepEqual(E.LEVELS.filter((l) => l.lay).map((l) => l.n).sort((a, b) => a - b), IDS.slice().sort((a, b) => a - b));
});

test('replay: clears best for the 20 ids only; every open level and world stays open; other keys untouched', () => {
  const sv = bigSave(), before = JSON.parse(JSON.stringify(sv)), op = openSet(sv), wo = E.WORLDS.map((W, w) => E.worldOpen(sv, w));
  const ids = E.replayNew(sv);
  assert.deepEqual(ids.slice().sort((a, b) => a - b), IDS.filter((n) => before.best[n]).sort((a, b) => a - b));
  IDS.forEach((n) => assert.equal(sv.best[n], undefined, 'cleared ' + n));
  Object.keys(before.best).forEach((k) => { if (!IDS.includes(+k)) assert.deepEqual(sv.best[k], before.best[k], 'kept ' + k); });
  assert.deepEqual(openSet(sv), op, 'same levels open');
  assert.deepEqual(E.WORLDS.map((W, w) => E.worldOpen(sv, w)), wo, 'same worlds open');
  IDS.forEach((n) => assert.ok(E.levelOpen(sv, n), n + ' still playable'));
  ['days', 'items', 'map', 'tries', 'hint', 'cur'].forEach((k) => assert.deepEqual(sv[k], before[k], k));
  assert.deepEqual(sv.bt, before.bt, 'boss tries kept');
  // the save round-trips: open and was survive a reload
  const back = E.readSave(JSON.stringify(sv));
  assert.deepEqual(back.best, sv.best); assert.deepEqual(openSet(back), op);
  assert.deepEqual(Object.keys(back.was).map(Number).sort((a, b) => a - b), ids.slice().sort((a, b) => a - b));
  assert.equal(E.replayable(back).length, 0, 'button hides: none of the 20 has stars');
  assert.deepEqual(E.replayNew(back), [], 'a second clear does nothing');
});

test('replay: next levels after a cleared one stay open on a small save; only won ids are touched', () => {
  const sv = E.blankSave();
  for (let p = 1; p <= 12; p++) sv.best[E.idAt(0, p)] = { st: 3, sc: 1 };   // World 1 up to 12 (id 11)
  assert.equal(E.idAt(0, 12), 11);
  assert.ok(E.levelOpen(sv, E.idAt(0, 13)));
  assert.deepEqual(E.replayable(sv), [11]);
  assert.deepEqual(E.replayNew(sv), [11]);
  assert.ok(E.levelOpen(sv, 11) && E.levelOpen(sv, E.idAt(0, 13)), '12 and 13 open');
  assert.ok(!E.levelOpen(sv, E.idAt(0, 14)), '14 was not open and stays shut');
  assert.equal(sv.best[18], undefined); assert.ok(!sv.was[18], 'an unwon id is not marked');
  assert.equal(E.nextUp(sv, 0), 11, 'the cleared level is next to play');
});

test('replay: Collection boss routes stay met (Wood Toggles, Calm Swap); a boss won again pays its milestone once', () => {
  const sv = E.blankSave(); sv.best[141] = { st: 2, sc: 5 }; sv.best[143] = { st: 1, sc: 5 };
  const st = mem({ 'og.pipswap.v1': sv, 'og.link.v1': { v: 1, on: 1, coins: 0, life: 0 } });
  const open = (id) => L.itemOf(st, id).open;
  assert.ok(open('pipswap.buttons.wood') && open('pipswap.mode.calm'));
  assert.ok(L.mark(st, 'pipswap', 'boss.141'), 'first boss win pays');
  const coins = JSON.parse(st.getItem('og.link.v1')).coins;
  E.replayNew(sv); st.setItem('og.pipswap.v1', JSON.stringify(sv));
  assert.equal(JSON.parse(st.getItem('og.pipswap.v1')).best[141], undefined);
  assert.ok(open('pipswap.buttons.wood'), 'World 1 boss route kept by was');
  assert.ok(open('pipswap.mode.calm'), 'World 2 boss route kept by was');
  assert.equal(L.mark(st, 'pipswap', 'boss.141'), null, 'won again: no second milestone');
  assert.equal(JSON.parse(st.getItem('og.link.v1')).coins, coins, 'no Pennies twice');
});

test('replay: readSave keeps was only for the 20 ids', () => {
  const b = E.readSave(JSON.stringify({ v: 2, best: {}, open: {}, was: { 11: 1, 12: 1, x: 1, 176: 0 } }));
  assert.deepEqual(b.was, { 11: 1 });
  assert.equal(E.readSave(JSON.stringify({ v: 2, best: {} })).was, undefined);
});
