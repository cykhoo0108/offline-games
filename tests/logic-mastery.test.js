// Pip Climb Mastery (v1.231.0, js/collect-data.js, js/link-collect.js; offline-apps-design/linked-games/mastery/DESIGN.md):
// the 51 Pip Town pieces read from Pip Climb's own record (og.dice.meta.v1 won.w, games/dice/meta/player.js). Tier 1 an L3
// win with a weapon, Tier 2 an L3 win with 5+ threat points, class banners, the Climb Tower, the Climb Master set, the
// Armsmaster secret, Linked games off, junk saves, old saves (M.winFill credits only what it can prove), and looks never
// changing what a Stats.record pays.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/link.js');
const C = require('../js/collect-data.js');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const meta = (w, more) => Object.assign({ won: { c: {}, w } }, more || {});
// v1.234.0: Pip Climb's Echo Tower (dice.mode.echo) is a mode, not a Pip Town piece
const pieces = (st) => { const o = {}; L.itemsOf(st, 'dice').forEach((x) => { if (x.kind !== 'mode') o[x.id] = x; }); return o; };
const open = (st) => L.itemsOf(st, 'dice').filter((x) => x.open && x.kind !== 'mode').map((x) => x.id).sort();
const ALL = Object.keys(C.CLIMB.names);

test('data: 22 weapons over the 6 classes match Pip Climb, 51 pieces, never for sale', () => {
  const real = {};
  D.CLASSES.forEach((k) => { real[k.id] = k.weapons.map((w) => w.id); });
  assert.deepStrictEqual(C.CLIMB.order, D.CLASSES.map((k) => k.id));
  C.CLIMB.order.forEach((c) => assert.deepStrictEqual(C.CLIMB.cls[c].weapons, real[c], c));
  assert.deepStrictEqual(ALL.slice().sort(), M.WEAPON_IDS.slice().sort());
  ALL.forEach((w) => assert.strictEqual(C.CLIMB.names[w], D.weapon(w).name, w));
  assert.strictEqual(C.CLIMB.MAX, M.MAX_PTS);
  assert.ok(C.CLIMB.PTS >= 1 && C.CLIMB.PTS <= M.MAX_PTS, '5 threat points is in range');
  const it = C.ITEMS.filter((x) => x.game === 'dice' && x.id !== 'dice.mode.echo');
  assert.strictEqual(it.length, 22 * 2 + 6 + 1);
  it.forEach((x) => { assert.ok(!x.price && x.only, x.id + ' not for sale'); assert.ok(x.routes.every((r) => r.own), x.id + ' own route'); assert.doesNotMatch(x.task, /L5/); });
  const cm = C.SETS.filter((s) => s.id === 'climbmaster')[0];
  assert.deepStrictEqual(cm.items, ALL.map((w) => 'dice.trophy.' + w));
});

test('fresh save: nothing open, the Armsmaster pieces are a secret', () => {
  const p = pieces(mem());
  assert.deepStrictEqual(Object.keys(p).filter((k) => p[k].open || p[k].ready), []);
  assert.ok(p['dice.flag.arms'].secret && p['dice.trophy.arms'].secret);
  assert.ok(!p['dice.flag.sword'].secret);
  assert.strictEqual(p['dice.tower.climb'].need, 22);
  const p2 = pieces(mem({ 'og.dice.meta.v1': meta({}, { armsOpen: 1 }) }));
  assert.ok(!p2['dice.flag.arms'].secret, 'open Armsmaster: no secret');
});

test('tiers: L3 any threats = pennant, L3+5 = gold trophy; other levels, Zen and ? never count', () => {
  const st = mem({ 'og.dice.meta.v1': meta({ sword: { 3: 0 }, dual: { 3: 4 }, long: { 3: 5 }, fire: { 3: 23 }, short: { 2: 9, 1: 0, 0: 0 }, longbow: { z: 0 }, cross: { '?': 0 }, acid: { 5: 6 }, oak: { 4: 2 } }) });
  assert.deepStrictEqual(open(st), ['dice.banner.warrior', 'dice.flag.acid', 'dice.flag.dual', 'dice.flag.fire', 'dice.flag.long', 'dice.flag.oak', 'dice.flag.sword',
    'dice.trophy.acid', 'dice.trophy.fire', 'dice.trophy.long'].sort());
  const p = pieces(st);
  assert.ok(p['dice.flag.sword'].ready && p['dice.trophy.long'].ready, 'met own route: Ready');
  assert.ok(p['dice.banner.warrior'].open, 'all 4 Warrior pennants: banner');
  assert.deepStrictEqual([p['dice.banner.archer'].have, p['dice.banner.archer'].need], [1, 4]);
  assert.deepStrictEqual([p['dice.tower.climb'].have, p['dice.tower.climb'].need], [3, 22]);
});

test('class banners and the Climb Tower, the Climb Master set', () => {
  const w = {}; ALL.forEach((x) => { w[x] = { 3: 5 }; });
  const st = mem({ 'og.dice.meta.v1': meta(w, { armsOpen: 1 }) });
  assert.strictEqual(open(st).length, 51);
  assert.ok(L.setsOf(st).filter((s) => s.id === 'climbmaster')[0].done);
  assert.ok(L.setTitle(st, 'climbmaster'));
  assert.strictEqual(L.read(st).title, 'climbmaster');
  w.arms = { 3: 4 };
  const st2 = mem({ 'og.dice.meta.v1': meta(w, { armsOpen: 1 }) });
  const p = pieces(st2);
  assert.ok(!p['dice.tower.climb'].open && p['dice.tower.climb'].have === 21, 'one weapon short of gold: no tower');
  assert.ok(p['dice.banner.magician'].open, 'Magician banner needs pennants only');
  assert.ok(!L.setsOf(st2).filter((s) => s.id === 'climbmaster')[0].done);
});

test('claim: own route, works with Linked games off, once; junk saves read as nothing', () => {
  const st = mem({ 'og.dice.meta.v1': meta({ bear: { 3: 1 } }), 'og.link.v1': { v: 1, on: 0 } });
  assert.ok(pieces(st)['dice.flag.bear'].open, 'shows with off');
  assert.deepStrictEqual(L.claimItem(st, 'dice.flag.bear').ok, true);
  assert.deepStrictEqual(L.claimItem(st, 'dice.flag.bear'), { ok: false, why: 'own' });
  assert.deepStrictEqual(L.claimItem(st, 'dice.trophy.bear'), { ok: false, why: 'task' });
  assert.deepStrictEqual(L.buyItem(st, 'dice.trophy.bear'), { ok: false, why: 'sale' });
  assert.ok(L.read(st).own['dice.flag.bear'], 'kept through a clean');
  for (const junk of ['nope', '[]', '{"won":5}', '{"won":{"w":{"sword":"x","dual":[3],"long":{"3":"a"}}}}', '{"won":{"w":{"sword":{"3":-9}}}}']) {
    const s2 = mem({ 'og.dice.meta.v1': junk });
    const o = open(s2);
    assert.ok(o.every((id) => /\.(sword|long)$/.test(id)) && o.every((id) => /^dice\.flag\./.test(id)), junk + ' -> ' + o);
  }
});

test('old saves: M.winFill credits L3 only where the record proves it, threat points only from Record runs', () => {
  // A class best of L3, one known Archer weapon (Stats sums): that weapon won L3, with 0 points.
  let st = M.winFill(M.blank(), { lv: { won: 0, wonA: 3 }, sums: { win_longbow: 2 }, runs: [] });
  let s = mem({ 'og.dice.meta.v1': st });
  assert.deepStrictEqual(open(s), ['dice.flag.longbow']);
  // Two known Archer weapons: the L3 cannot be pinned on either.
  st = M.winFill(M.blank(), { lv: { won: 0, wonA: 3 }, sums: { win_longbow: 1, win_short: 1 }, runs: [] });
  assert.deepStrictEqual(open(mem({ 'og.dice.meta.v1': st })), []);
  // A Record run carries the exact level and threat points.
  st = M.winFill(M.blank(), { lv: { won: 3 }, sums: {}, runs: [{ end: 'won', cls: 'mage', weapon: 'storm', level: 3, threat: 6 }, { end: 'won', cls: 'mage', weapon: 'rune', level: 3, threat: 4 }] });
  assert.deepStrictEqual(open(mem({ 'og.dice.meta.v1': st })), ['dice.flag.rune', 'dice.flag.storm', 'dice.trophy.storm']);
  // A live win (M.winAdd) at L3 with a 5-point pick; the tutorial and Zen never count.
  st = M.blank();
  M.winAdd(st, { cls: 'druid', weapon: 'owl', level: 3, thrPick: { hit: 1, boss: 1, camp: 1 }, over: { won: true } });
  M.winAdd(st, { cls: 'druid', weapon: 'wolf', level: D.ZEN, over: { won: true } });
  M.winAdd(st, { cls: 'druid', weapon: 'bear', level: 3, tut: true, over: { won: true } });
  assert.strictEqual(M.threatPts({ hit: 1, boss: 1, camp: 1 }), 5);
  assert.deepStrictEqual(open(mem({ 'og.dice.meta.v1': st })), ['dice.flag.owl', 'dice.trophy.owl']);
});

test('looks never change pays: a Stats.record pays the same with every Mastery piece', () => {
  const w = {}; ALL.forEach((x) => { w[x] = { 3: 9 }; });
  const rec = { result: 'win', score: 10, level: 'all', extra: { level: 3 } };
  const pay = (st) => { const r = L.note(st, 'dice', rec, new Date(2026, 11, 28, 10)); return [r && r.coins, L.read(st).coins]; };
  const a = mem(), b = mem({ 'og.dice.meta.v1': meta(w, { armsOpen: 1 }) });
  assert.deepStrictEqual(pay(a), pay(b));
});
