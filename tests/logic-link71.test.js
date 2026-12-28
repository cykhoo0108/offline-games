// Linked games Phase 7.1 (v1.234.0, js/collect-data.js, js/link-collect.js, games/pipswap/pipswap.js S.calm,
// games/dice/logic/echo.js, games/piprails/logic/progress.js; offline-apps-design/linked-games/phase7-1/NOTES.md): the 3
// gated modes in adventure games (Pip Swap Calm Swap, Pip Climb Echo Tower, Pip Rails Long Trip): own routes from each
// game's own save (old progress counts, Linked games off still opens), Pennies, Claim, never a Try; Calm rules (no move
// limit, no loss, no stars, a normal game unchanged); the Echo Tower (the week's seed, 5 fights in a line, the gift,
// no retries, the record); the Long Trip record.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/link.js');
const C = require('../js/collect-data.js');
require('../js/collect-art.js');
require('../js/collect-art7.js');
require('../js/collect-art71.js');
const A = globalThis.OGCollectArt;
const E = require('../games/pipswap/pipswap.js');
const D = require('../games/dice/dice.js');
const R = require('../games/piprails/logic/progress.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const AT = new Date(2026, 11, 28, 10);
const NEW = ['pipswap.mode.calm', 'dice.mode.echo', 'piprails.mode.trip'];

test('data: 3 more gated modes, each with an own route in its own game, a price, art; never a Try kind', () => {
  assert.deepStrictEqual(C.GATED.slice(3, 6), NEW);
  NEW.forEach((id) => {
    const it = C.ITEMS.find((x) => x.id === id);
    assert.ok(it, id);
    assert.strictEqual(it.game, id.split('.')[0]);
    assert.ok(it.routes.length === 1 && it.routes[0].own, id + ' own route only');
    assert.ok(it.price > 0, id + ' price');
    assert.ok(A.of(id).startsWith('<svg') && A.of(id).indexOf('#2f63b3') > 0, id + ' art');
    assert.strictEqual(L.tryLook(mem(), id, AT).why, 'kind');
  });
});

test('fresh save: all 3 locked with their tasks', () => {
  const st = mem();
  NEW.forEach((id) => { const x = L.itemOf(st, id); assert.ok(!x.open && !x.ready, id); assert.strictEqual(x.kind, 'mode'); });
  assert.strictEqual(L.itemOf(st, 'pipswap.mode.calm').task, 'Beat a World 2 boss');
  assert.deepStrictEqual([L.itemOf(st, 'piprails.mode.trip').have, L.itemOf(st, 'piprails.mode.trip').need], [0, 2]);
});

test('own routes read each game\u2019s own save and work with Linked games off', () => {
  [1, 0].forEach((on) => {
    const st = mem({ 'og.link.v1': { v: 1, on }, 'og.pipswap.v1': { v: 2, best: { 144: { st: 1, sc: 10 } } },
      'og.dice.meta.v1': { v: 1, won: { w: { short: { 2: 0 } } } }, 'og.piprails.quests.v1': { my: { s1: 1, lm: 1, s2: 1, fl: 1 }, vale: { a: 1, b: 1, c: 1, d: 1 } } });
    NEW.forEach((id) => { const x = L.itemOf(st, id); assert.ok(x.open && x.ready, id + ' on=' + on); });
    assert.strictEqual(L.claimItem(st, 'dice.mode.echo', AT).ok, true);
    assert.ok(L.itemOf(st, 'dice.mode.echo').own);
  });
  // not enough: a World 1 boss, an L1 win (and Zen), 4 quests on one world and 3 on another
  const st = mem({ 'og.pipswap.v1': { v: 2, best: { 141: { st: 3, sc: 10 }, 142: { st: 3, sc: 10 } } }, 'og.dice.meta.v1': { v: 1, won: { w: { sword: { 1: 0, z: 0 } } } },
    'og.piprails.quests.v1': { my: { s1: 1, lm: 1, s2: 1, fl: 1 }, wilds: { s1: 1, fl: 1, s2: 1 } } });
  NEW.forEach((id) => assert.ok(!L.itemOf(st, id).open, id + ' stays locked'));
  // the old level record counts too (og.dice.level.v1 won: from before won.w kept levels)
  assert.ok(L.itemOf(mem({ 'og.dice.level.v1': { won: 3, pick: 3 } }), 'dice.mode.echo').open);
});

test('Pennies buy a mode sooner (on only)', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1, coins: 50, life: 50 } });
  assert.strictEqual(L.buyItem(st, 'pipswap.mode.calm', AT).ok, true);
  assert.ok(L.itemOf(st, 'pipswap.mode.calm').open);
  assert.strictEqual(L.buyItem(mem({ 'og.link.v1': { v: 1, on: 0, coins: 50 } }), 'dice.mode.echo', AT).why, 'off');
});

test('Calm Swap: no move limit, no loss, no stars; a normal game is unchanged', () => {
  const def = E.level(26), seed = 12345;
  const a = E.botRun(def, seed, {}), b = E.botRun(def, seed, {});
  assert.deepStrictEqual(a, b, 'the same normal game for a seed');
  const S = E.start(def, seed); S.calm = 1;
  let n = 0;
  while (!S.over && n < 600) { const m = E.botPick(S); if (!m) { E.shuffle(S); continue; } E.move(S, m[0], m[1]); n++; }
  assert.strictEqual(S.over, 'won');
  assert.strictEqual(S.moves, def.m, 'moves never go down');
  assert.ok(S.used > 0 && S.stars === 0 && S.finish === 0 && S.left === 0);
  // bobbins never run out, mildew never grows
  const bob = E.LEVELS.find((x) => x.goals.some((g) => g.t === 'bobbin'));
  const T = E.start(bob, 7); T.calm = 1;
  for (let k = 0; k < 40 && !T.over; k++) { const m = E.botPick(T); if (m) E.move(T, m[0], m[1]); }
  assert.notStrictEqual(T.over, 'lost');
  assert.notStrictEqual(T.why, 'bobbin');
});

test('Echo Tower: the week, its seed, 5 fights in a line, the same for every phone', () => {
  assert.strictEqual(D.echoWeek(new Date(2026, 11, 28, 9)), '2026-12-28');
  assert.strictEqual(D.echoWeek(new Date(2027, 0, 3, 23)), '2026-12-28', 'Sunday is the same week');
  assert.strictEqual(D.echoWeek(new Date(2027, 0, 4, 1)), '2027-01-04');
  assert.strictEqual(D.echoSeed('2026-12-28'), 55131, 'pinned: shared towers must never change');
  assert.strictEqual(D.echoCode('2026-12-28', 'short'), 'R1ASN-55131');
  const rooms = D.echoRooms(D.echoSeed('2026-12-28'));
  assert.deepStrictEqual(rooms.map((r) => r.kind), ['fight', 'boss', 'elite', 'boss', 'boss']);
  assert.deepStrictEqual(rooms.map((r) => r.foe), ['bat', 'toad', 'ghost', 'golem', 'king'], 'pinned foes');
  const s = D.newEcho('2026-12-28', 'short');
  assert.ok(s.echo === '2026-12-28' && s.level === 1 && !s.tree && !s.thr && !s.pact);
  assert.ok(s.phase === 'reward' && s.offer.length === 3 && s.echoGift, 'it opens with a gift pick');
  assert.ok(!s.gear[0].dn, 'the weapon starts at its base');
  assert.ok(D.cantRetry(s) && D.cantRestart(s, 'turn') && D.cantRestart(s, 'fight'), 'no retries');
  D.take(s, 0, s.gear.length >= D.maxGear(s) ? 1 : undefined);
  assert.strictEqual(s.phase, 'map');
  assert.deepStrictEqual(D.choices(s), [0]);
  const m = D.mapOf(s);
  assert.ok(m.echo && m.types.join() === 'fight,boss' && m.boss === 1);
  // a normal run is unchanged by the tower
  const r = D.newRun('R1ASN-55131');
  assert.ok(!r.echo && r.phase === 'map' && D.mapOf(r).types.length > 5);
});

test('Echo Tower: foe health shares, and the record (best a week, towers cleared)', () => {
  assert.strictEqual(D.ECHO_HP.length, D.ECHO_FIGHTS);
  const s = D.newEcho('2026-12-28', 'sword'), n = D.newRun('R1SN-55131');
  assert.strictEqual(D.foeHpOf(s, 'bat', false), D.foeHpOf(n, 'bat', false), 'fight 1: full health');
  s.fights = 1;
  assert.ok(D.foeHpOf(s, 'toad', false) < D.foeHpOf(n, 'toad', false), 'the floor 1 boss: less');
  let rec = D.echoRead(null, '2026-12-28');
  assert.deepStrictEqual(rec, { v: 1, wk: '2026-12-28', best: 0, tries: 0, weeks: 0 });
  rec = D.echoAdd(rec, { echo: '2026-12-28', fights: 1, elites: 0, bosses: 1 });
  rec = D.echoAdd(rec, { echo: '2026-12-28', fights: 1, elites: 0, bosses: 0 });
  assert.deepStrictEqual([rec.best, rec.tries], [2, 2]);
  rec = D.echoAdd(rec, { echo: '2026-12-21', fights: 1, elites: 1, bosses: 3 });
  assert.strictEqual(rec.tries, 2, 'an old week\u2019s run counts for nothing');
  rec = D.echoAdd(rec, { echo: '2026-12-28', fights: 1, elites: 1, bosses: 3 });
  assert.deepStrictEqual([rec.best, rec.weeks], [5, 1]);
  const next = D.echoRead(JSON.stringify(rec), '2027-01-04');
  assert.deepStrictEqual([next.best, next.tries, next.weeks], [0, 0, 1], 'a new week starts at 0, cleared towers stay');
  assert.strictEqual(D.echoRead('{bad', '2027-01-04').best, 0);
});

test('Long Trip: the record a world', () => {
  const rec = R.tripRec({ v: 1, worlds: { my: { n: 2, best: 200 }, myb: { n: 1, best: 9 }, nope: { n: 1, best: 3 }, wilds: { n: 0 } } });
  assert.deepStrictEqual(rec, { v: 1, worlds: { my: { n: 2, best: 200 } } });
  assert.strictEqual(R.tripAdd(rec, 'my', 190), false);
  assert.strictEqual(R.tripAdd(rec, 'my', 230), true);
  assert.strictEqual(R.tripAdd(rec, 'vale', 150), true);
  assert.deepStrictEqual(rec.worlds, { my: { n: 4, best: 230 }, vale: { n: 1, best: 150 } });
  assert.deepStrictEqual(R.tripRec('x'), { v: 1, worlds: {} });
});

test('Phase 7.1 files stay under the size cap', () => {
  const fs = require('fs'), path = require('path');
  ['js/collect-art71.js', 'games/pipswap/ui/calm.js', 'games/dice/logic/echo.js', 'games/dice/ui/echo.js', 'games/piprails/ui/trip.js'].forEach((f) => {
    assert.ok(fs.statSync(path.join(__dirname, '..', f)).size < 40 * 1024, f);
  });
});
