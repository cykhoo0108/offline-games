// Linked games Phase 7.2 (v1.238.0, js/collect-data.js, js/link-collect.js, js/collect-art72.js;
// offline-apps-design/linked-games/phase7-2/NOTES.md): Pip Rails Kite Coast Day + Night, Pip Swap World 8 The Attic
// Trunk, Bug Path Pantry Raid (places) and Spider Red & Black (a mode, id spider.mode.two). Own routes from each game's
// own save (old progress counts, Linked games off still opens), Pennies, never a Try; art for each tile; files precached.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/link.js');
const C = require('../js/collect-data.js');
require('../js/collect-art.js');
require('../js/collect-art7.js');
require('../js/collect-art71.js');
require('../js/collect-art72.js');
const A = globalThis.OGCollectArt;

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const AT = new Date(2026, 11, 28, 10);
const NEW = ['piprails.map.kite', 'piprails.map.kiteb', 'pipswap.map.attic', 'bugpath.map.pantry', 'spider.mode.two'];
const q8 = () => ({ a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1 });

test('data: 4 places and a mode, each with an own route, a price, art; never a Try kind', () => {
  assert.deepStrictEqual(C.GATED.slice(6), ['spider.mode.two']);
  NEW.forEach((id) => {
    const it = C.ITEMS.find((x) => x.id === id);
    assert.ok(it, id);
    assert.strictEqual(it.game, id.split('.')[0]);
    assert.ok(it.routes.length === 1 && it.routes[0].own, id + ' own route only');
    assert.ok(it.price > 0, id + ' price');
    assert.ok(A.of(id).startsWith('<svg'), id + ' art');
    assert.strictEqual(L.tryLook(mem(), id, AT).why, 'kind');
  });
  assert.strictEqual(C.ITEMS.find((x) => x.id === 'spider.mode.two').name, 'Red & Black');
  assert.ok(A.of('spider.mode.two').indexOf('#2f63b3') > 0, 'a mode tile has the blue tab');
});

test('fresh save: all locked with their tasks', () => {
  const st = mem();
  NEW.forEach((id) => { const x = L.itemOf(st, id); assert.ok(!x.open && !x.ready, id); });
  assert.deepStrictEqual([L.itemOf(st, 'piprails.map.kite').have, L.itemOf(st, 'piprails.map.kite').need], [0, 16]);
  assert.deepStrictEqual([L.itemOf(st, 'bugpath.map.pantry').have, L.itemOf(st, 'bugpath.map.pantry').need], [0, 5]);
  assert.strictEqual(L.itemOf(st, 'pipswap.map.attic').task, 'Beat a World 7 boss');
});

test('own routes read each game\u2019s own save and work with Linked games off', () => {
  [1, 0].forEach((on) => {
    const st = mem({ 'og.link.v1': { v: 1, on },
      'og.piprails.quests.v1': { my: q8(), wilds: q8(), kite: { a: 1, b: 1, c: 1, d: 1 } },
      'og.pipswap.v1': { v: 2, best: { 154: { st: 1, sc: 10 } } },
      'og.bugpath.v2': { v: 2, best: { 26: { won: 1 }, 27: { won: 1 }, 28: { won: 1 }, 29: { won: 1 }, 30: { won: 1 } } },
      'og.stats.v1': { games: { spider: { played: 5, won: 3, sums: { w2: 3 }, best: {} } } } });
    NEW.forEach((id) => { const x = L.itemOf(st, id); assert.ok(x.open, id + ' on=' + on); });
  });
  // not enough: 15 quests in all, 3 on Kite Coast; a World 7 level (not its boss); 4 of 5 Roof stages; 2 wins at 2 suits
  const st = mem({ 'og.piprails.quests.v1': { my: q8(), wilds: { a: 1, b: 1, c: 1, d: 1 }, kite: { a: 1, b: 1, c: 1 } },
    'og.pipswap.v1': { v: 2, best: { 152: { st: 3, sc: 10 }, 142: { st: 3, sc: 10 } } },
    'og.bugpath.v2': { v: 2, best: { 26: { won: 1 }, 27: { won: 1 }, 28: { won: 1 }, 29: { won: 1 }, 30: { won: 0 } } },
    'og.stats.v1': { games: { spider: { played: 9, won: 9, sums: { w2: 2 }, best: { s1: { score: 900 } } } } } });
  ['piprails.map.kiteb', 'pipswap.map.attic', 'bugpath.map.pantry', 'spider.mode.two'].forEach((id) => assert.ok(!L.itemOf(st, id).open, id + ' stays locked'));
  // an old Spider save with a 2-suit best (before w2 was kept) counts 1 of 3
  assert.strictEqual(L.itemOf(mem({ 'og.stats.v1': { games: { spider: { best: { s2: { score: 500 } } } } } }), 'spider.mode.two').have, 1);
});

test('Pennies buy them sooner (on only)', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1, coins: 200, life: 200 } });
  assert.strictEqual(L.buyItem(st, 'spider.mode.two', AT).ok, true);
  assert.strictEqual(L.buyItem(st, 'bugpath.map.pantry', AT).ok, true);
  assert.ok(L.itemOf(st, 'spider.mode.two').open && L.itemOf(st, 'bugpath.map.pantry').open);
  assert.strictEqual(L.buyItem(mem({ 'og.link.v1': { v: 1, on: 0, coins: 200 } }), 'pipswap.map.attic', AT).why, 'off');
});

test('every new file is precached and under the size cap', () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  ['js/collect-art72.js', 'games/spider/spider-mode.js', 'games/spider/spider-mode-ui.js', 'games/pipswap/ps-attic.js', 'games/pipswap/ps-attic-ui.js',
    'games/pipswap/ui/attic.js', 'games/piprails/data/maps/kite.js', 'games/piprails/data/maps/kite-b.js',
    'games/bugpath/data/pantry.js', 'games/bugpath/logic/pantry.js', 'games/bugpath/ui/pantry.js', 'games/bugpath/css/pantry.css'].forEach((f) => {
    assert.ok(sw.indexOf("'./" + f + "'") > 0, f + ' precached');
    assert.ok(fs.statSync(path.join(__dirname, '..', f)).size < 80000, f + ' size');
  });
});
