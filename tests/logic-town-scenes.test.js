// Home Pip Town card scenes (v1.240.0, js/town-scenes.js + js/town-scene-climb.js; offline-apps-design/linked-games/
// town-scenes/DESIGN.md): the registry, the saved pick and its fallbacks, the Town words, and the Climb Yard display
// room read from Pip Climb's own record (og.dice.meta.v1).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/link.js');
const S = require('../js/town-scenes.js');
globalThis.OGTownScenes = S;
require('../js/town-scene-climb.js');
const A = require('../js/town-art.js');
const M = require('../js/mastery-art.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const LINK = { v: 1, on: 1, coins: 10, stamps: { klondike: '2026-12-20' } };
const ctx = (meta, more) => { const st = mem(Object.assign({ 'og.link.v1': LINK }, meta ? { 'og.dice.meta.v1': meta } : {}, more || {})); return { s: L.read(st), store: st, L, A, M }; };
const won = (w) => ({ v: 1, won: { c: {}, w } });

test('registry: Town first, then Climb Yard; every scene has its parts; add skips a taken id', () => {
  assert.deepStrictEqual(S.list().map((x) => x.id), ['town', 'climb']);
  S.list().forEach((sc) => {
    ['id', 'name', 'line', 'cls', 'href'].forEach((k) => assert.strictEqual(typeof sc[k], 'string', sc.id + ' ' + k));
    ['open', 'row', 'words'].forEach((k) => assert.strictEqual(typeof sc[k], 'function', sc.id + ' ' + k));
  });
  S.add({ id: 'town', name: 'Other' });
  assert.strictEqual(S.get('town').name, 'Town');
  assert.strictEqual(S.list().length, 2);
});

test('saved pick: default Town; a known open id; unknown, junk or locked go back to Town', () => {
  const c = ctx(won({ sword: { 3: 0 } }));
  assert.strictEqual(S.read(c.store), 'town');
  assert.strictEqual(S.pick(S.read(c.store), c).id, 'town');
  assert.ok(S.save(c.store, 'climb'));
  assert.strictEqual(c.store.getItem(S.KEY), 'climb');
  assert.strictEqual(S.pick(S.read(c.store), c).id, 'climb');
  assert.strictEqual(S.save(c.store, 'nope'), false, 'an unknown id is not saved');
  assert.strictEqual(S.pick('nope', c).id, 'town');
  assert.strictEqual(S.read(mem({ [S.KEY]: '<b>' })), 'town', 'junk reads as Town');
  const locked = ctx(null, { [S.KEY]: 'climb' });
  assert.strictEqual(S.pick(S.read(locked.store), locked).id, 'town', 'locked: Town');
  assert.strictEqual(locked.store.getItem(S.KEY), 'climb', 'the pick is kept');
  assert.strictEqual(S.read({ getItem: () => { throw new Error('no'); } }), 'town');
});

test('Town: today\'s card words and buildings', () => {
  const c = ctx();
  const w = S.get('town').words(c), t = L.townOf(c.s);
  assert.strictEqual(w.n, t.built + ' of ' + t.all + ' built');
  assert.match(w.label, /^Pip Town: /);
  assert.match(S.get('town').row(c), /class="twc-b"/);
  assert.deepStrictEqual(S.isOpen(S.get('town'), c), { open: true });
});

test('Climb Yard: locked with its task before a Mastery piece; opens with an L3 win', () => {
  const cl = S.get('climb');
  assert.deepStrictEqual(S.isOpen(cl, ctx()), { open: false, task: 'Win Pip Climb at L3 to open' });
  assert.strictEqual(S.isOpen(cl, ctx(won({ sword: { 2: 0, z: 0 } }))).open, false, 'L2 and Zen wins do not count');
  assert.strictEqual(S.isOpen(cl, ctx(won({ sword: { 3: 0 } }))).open, true);
  assert.strictEqual(S.isOpen(cl, { store: mem(), s: L.read(mem()) }).open, false, 'no OGLink: locked');
});

test('Climb Yard room: counts, class order, banners, gold, tower; words and the SVG', () => {
  const cl = S.get('climb');
  const c = ctx(won({ sword: { 3: 6 }, dual: { 3: 1 }, long: { 3: 0 }, fire: { 3: 5 }, short: { 3: 9 } }));
  const r = cl.room(c);
  assert.deepStrictEqual(r.flags, ['warrior', 'warrior', 'warrior', 'warrior', 'archer']);
  assert.deepStrictEqual(r.cups, ['warrior', 'warrior', 'archer']);
  assert.deepStrictEqual(r.banners.map((b) => b.on), [true, false, false, false, false, false]);
  assert.strictEqual(r.tower, false);
  assert.strictEqual(r.n, 5 + 3 + 1);
  assert.strictEqual(r.all, 51);
  const w = cl.words(c);
  assert.strictEqual(w.n, '9 of 51 pieces');
  assert.strictEqual(w.r, 'Climb Yard \u00b7 3 gold trophies');
  assert.match(w.label, /Climb Yard: 9 of 51 pieces, 3 gold trophies/);
  const svg = cl.row(c);
  assert.match(svg, /^<svg class="twc-room" viewBox="0 0 150 80"/);
  assert.strictEqual((svg.match(/stroke-dasharray/g) || []).length, (9 - 5) + 5 + (6 - 3) + 1, 'empty slots are dashed');
  assert.ok(svg.includes(M.CLS.warrior) && svg.includes(M.CLS.archer));
  assert.strictEqual(cl.words(ctx(won({ sword: { 3: 0 } }))).r, 'Climb Yard \u00b7 win at L3+5 for gold');
  assert.strictEqual(cl.words(ctx(won({ sword: { 3: 5 } }))).r, 'Climb Yard \u00b7 1 gold trophy');
});

test('Climb Yard room: every weapon at gold stands the Climb Tower; slots just fill', () => {
  const w = {};
  L.COLLECT.CLIMB.order.forEach((c) => L.COLLECT.CLIMB.cls[c].weapons.forEach((x) => { w[x] = { 3: 9 }; }));
  const c = ctx(won(w)), cl = S.get('climb'), r = cl.room(c);
  assert.strictEqual(r.tower, true);
  assert.strictEqual(r.n, 51);
  assert.strictEqual(cl.words(c).r, 'Climb Yard \u00b7 the Climb Tower stands');
  assert.doesNotMatch(cl.row(c), /stroke-dasharray/, 'no empty slot left');
});
