// Looks for 4 adventure games (v1.261.0, js/collect-looks.js, js/collect-art9.js, js/link-collect.js { played }): the Looks
// rows of Pip Parade, Pip Farm, Pip Swap and Bug Path. Data and art, own routes from each game's own record, Pennies,
// claim and the save keeping them, Try it once today, the festival pieces (a festival done before this release makes its
// new piece Ready; the next one done lands it at once), and nothing old changing. Design: offline-apps-design/new-ideas/looks-4/NOTES.md.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/link.js');
const C = require('../js/collect-data.js');
require('../js/collect-art9.js');   // sets globalThis.OGCollectArt9

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day, h) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h || 10);
const games = (o) => { const g = {}; Object.keys(o).forEach((k) => { g[k] = { played: o[k][0], won: o[k][1] }; }); return { games: g }; };
const by = (st, game, d) => { const o = {}; L.itemsOf(st, game, d ? at(d) : undefined).forEach((x) => { o[x.id] = x; }); return o; };
const ROW = { pipparade: 'garland', pipfarm: 'field', pipswap: 'buttons', bugpath: 'box' };
const ART = globalThis.OGCollectArt9;

test('data: one row a game, a free default, 3 earned looks with a price, 1 festival look; art for each', () => {
  Object.keys(ROW).forEach((g) => {
    assert.deepStrictEqual(C.ROWS[g], [{ kind: ROW[g], def: C.ROWS[g][0].def }]);
    const it = C.ITEMS.filter((x) => x.game === g && x.id.split('.')[1] === ROW[g]);
    assert.strictEqual(it.length, 5, g);
    assert.ok(it[0].starter && it[0].id === C.ROWS[g][0].def, g + ' default first');
    it.slice(1).forEach((x) => {
      assert.match(x.id, /^[a-z]+\.[a-z]+\.[a-z]+$/);
      assert.ok(x.price >= 15 && x.price <= 25, x.id + ' price in line with other looks');
      assert.ok(x.routes.length && x.task, x.id);
      if (!x.fest) assert.ok(x.routes[0].own, x.id + ' opens in its own game');
      assert.ok(ART.of(x.id).startsWith('<svg'), x.id + ' art');
    });
    assert.ok(ART.of(it[0].id).startsWith('<svg'));
    assert.strictEqual(it.filter((x) => x.fest).length, 1, g + ' one festival look');
    assert.ok(C.TRY_KINDS.indexOf(ROW[g]) >= 0, g + ' try');
    assert.ok(C.KINDS[ROW[g]], g + ' kind name');
  });
  assert.deepStrictEqual(Object.keys(ART.SWAP), ['wood', 'shell', 'sweet', 'rain']);
  Object.keys(ART.SWAP).forEach((n) => assert.ok(ART.SWAP[n].c.length === 6 && ART.SWAP[n].rim.length === 6, n + ': 6 kinds'));
  ['bunting', 'lights', 'stars', 'kite'].forEach((n) => { const s = ART.garland(n, 360); assert.ok(s.startsWith('<svg') && s.indexOf('width="360"') > 0, n); });
  assert.ok(ART.garland('kite', 720, true).indexOf('preserveAspectRatio="xMidYMin slice"') > 0);
  assert.strictEqual(ART.garland('nope', 300), '');
});

test('festivals: Kite, Chinese New Year, Rain and Snow each give one of these looks; Lantern keeps its two', () => {
  const F = {}; C.FESTS.forEach((x) => { F[x.id] = x.items; });
  assert.deepStrictEqual(F.kite, ['season.fest.kite', 'cards.back.kite', 'pipparade.garland.kite']);
  assert.deepStrictEqual(F.cny, ['season.fest.cny', 'cards.back.mandarin', 'pipfarm.field.mandarin']);
  assert.deepStrictEqual(F.rain, ['season.fest.rain', 'tiptoe.hazard.rain', 'pipswap.buttons.rain']);
  assert.deepStrictEqual(F.snow, ['season.fest.snow', 'gomoku.stones.snow', 'bugpath.box.frost']);
  assert.deepStrictEqual(F.lantern, ['season.fest.lantern', 'xiangqi.board.lantern']);
  // loading the file twice adds nothing twice
  require('../js/collect-looks.js').add(C);
  assert.strictEqual(C.ITEMS.filter((x) => x.id === 'bugpath.box.frost').length, 1);
  assert.strictEqual(C.FESTS.filter((x) => x.id === 'snow')[0].items.length, 3);
});

test('fresh save: only the defaults are open; own routes read each game\u2019s record, also with Linked games off', () => {
  let b = Object.assign(by(mem(), 'pipparade'), by(mem(), 'pipfarm'), by(mem(), 'pipswap'), by(mem(), 'bugpath'));
  Object.keys(ROW).forEach((g) => assert.ok(b[C.ROWS[g][0].def].open));
  assert.deepStrictEqual(Object.keys(b).filter((k) => b[k].open && !/\.map\./.test(k)).sort(), Object.keys(ROW).map((g) => C.ROWS[g][0].def).sort());
  const st = mem({ 'og.link.v1': { v: 1, on: 0 }, 'og.stats.v1': games({ pipparade: [30, 20], pipfarm: [5, 0], pipswap: [60, 39], bugpath: [50, 40] }),
    'og.pipswap.v1': { v: 2, best: { 141: { st: 1, sc: 10 } } }, 'og.bugpath.v2': { v: 2, best: { 1: { won: 1 }, 2: { won: 1 }, 3: { won: 1 }, 4: { won: 1 }, 5: { won: 1 } } } });
  b = Object.assign(by(st, 'pipparade'), by(st, 'pipfarm'), by(st, 'pipswap'), by(st, 'bugpath'));
  assert.ok(b['pipparade.garland.bunting'].open && b['pipparade.garland.lights'].open && !b['pipparade.garland.stars'].open);
  assert.deepStrictEqual([b['pipparade.garland.stars'].have, b['pipparade.garland.stars'].need], [20, 40]);
  assert.ok(b['pipfarm.field.orchard'].open && b['pipfarm.field.paddy'].open && !b['pipfarm.field.seaside'].open, 'replants: Stats played (5)');
  assert.ok(b['pipswap.buttons.wood'].open && !b['pipswap.buttons.sweet'].open && !b['pipswap.buttons.shell'].open);
  assert.strictEqual(b['pipswap.buttons.shell'].have, 39);
  assert.ok(b['bugpath.box.picnic'].open && !b['bugpath.box.crane'].open && b['bugpath.box.pale'].open);
});

test('Pip Farm Paddy Field: Pip Rails quests on Malaysia open it sooner (a link route: Ready, then claim)', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1, rails: { my: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] } } });
  const x = by(st, 'pipfarm')['pipfarm.field.paddy'];
  assert.ok(x.ready && !x.open);
  assert.ok(L.claimItem(st, 'pipfarm.field.paddy').ok);
  assert.ok(by(st, 'pipfarm')['pipfarm.field.paddy'].open);
});

test('Pennies: buy each look sooner (on only); the save keeps it; a festival look costs double out of season', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1, coins: 200, life: 200 } }), d = at('2026-12-29');
  assert.deepStrictEqual(L.buyItem(st, 'pipswap.buttons.wood', d), { ok: true, coins: 185 });
  assert.deepStrictEqual(L.buyItem(st, 'bugpath.box.pale', d), { ok: true, coins: 160 });
  assert.deepStrictEqual(L.buyItem(st, 'pipparade.garland.kite', d), { ok: true, coins: 110 });   // Kite Week is in March: 2 x 25
  assert.deepStrictEqual(L.buyItem(st, 'pipswap.buttons.wood', d).why, 'open');
  assert.strictEqual(L.buyItem(st, 'pipfarm.field.meadow', d).ok, false);
  const s = L.read(st);
  ['pipswap.buttons.wood', 'bugpath.box.pale', 'pipparade.garland.kite'].forEach((id) => assert.ok(s.own[id], id + ' saved'));
  // the save round trip keeps them (cleaning keeps only known items)
  st.setItem(L.KEY, JSON.stringify(s));
  assert.ok(L.read(st).own['bugpath.box.pale']);
  const off = mem({ 'og.link.v1': { v: 1, on: 0, coins: 99 } });
  assert.strictEqual(L.buyItem(off, 'pipswap.buttons.wood', d).why, 'off');
});

test('Snow Week 2026 done before this release: the Frost tower box is Ready to claim, nothing owned changes', () => {
  const own = { 'season.fest.snow': '2026-12-16', 'gomoku.stones.snow': '2026-12-16', 'avatar.coat.snow': '2026-12-16' };
  const st = mem({ 'og.link.v1': { v: 1, on: 1, coins: 3, life: 3, own: own, fy: { snow: 2026 } } });
  const x = by(st, 'bugpath', '2026-12-29')['bugpath.box.frost'];
  assert.ok(x.ready && !x.open, 'Ready');
  Object.keys(own).forEach((id) => assert.ok(L.read(st).own[id], id + ' still owned'));
  assert.ok(L.claimItem(st, 'bugpath.box.frost').ok);
  assert.ok(by(st, 'bugpath')['bugpath.box.frost'].open);
  assert.strictEqual(L.read(st).coins, 3, 'claim is free');
});

test('Rain Week: 5 daily wins land the Raindrops buttons at once with the sticker', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1, coins: 0, life: 0 } });
  let r;
  ['2027-06-01', '2027-06-02', '2027-06-03', '2027-06-04', '2027-06-05'].forEach((d) => { r = L.note(st, 'sudoku', { result: 'win', daily: true }, at(d)); });
  assert.ok(r.season && r.season.done);
  assert.ok(r.season.got.indexOf('pipswap.buttons.rain') >= 0 && r.season.got.indexOf('season.fest.rain') >= 0);
  assert.ok(by(st, 'pipswap', '2027-06-06')['pipswap.buttons.rain'].open);
});

test('Try it once today works for these looks', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1 } }), d = at('2026-12-28');
  assert.deepStrictEqual(L.tryLook(st, 'pipswap.buttons.sweet', d), { ok: true });
  assert.strictEqual(L.tryLook(st, 'bugpath.box.crane', d).ok, false, 'one try a day');
});

test('pages: the data loads after js/collect-data.js on every page; the Looks rows and art on the 4 games', () => {
  const root = path.join(__dirname, '..');
  const pages = require('../tools/defer-meta.js').pages().map((p) => p.file).concat(['passport/index.html', 'town/index.html']);
  pages.forEach((f) => {
    const s = fs.readFileSync(path.join(root, f), 'utf8'), a = s.indexOf('js/collect-data.js"'), b = s.indexOf('js/collect-looks.js"');
    if (a < 0) return assert.ok(b < 0, f);
    assert.ok(b > a && s.slice(a, b).split('<script').length === 2, f + ': collect-looks.js right after collect-data.js');
  });
  Object.keys(ROW).forEach((g) => {
    const s = fs.readFileSync(path.join(root, 'games', g, 'index.html'), 'utf8');
    assert.ok(s.indexOf('data-look-game="' + g + '" data-look-key="og.' + g + '.looks.v1"') > 0, g + ' row');
    ['js/collect-art9.js', 'js/look-row.js', 'js/looks-auto.js', 'css/look-row.css', 'css/looks9.css'].forEach((f) => assert.ok(s.indexOf('../../' + f) > 0, g + ' ' + f));
  });
  const sw = JSON.parse(fs.readFileSync(path.join(root, 'sw-files.json'), 'utf8'));
  const list = JSON.stringify(sw);
  ['js/collect-looks.js', 'js/collect-art9.js', 'css/looks9.css', 'games/pipparade/looks.js', 'games/pipswap/ui/looks.js', 'games/bugpath/ui/looks.js'].forEach((f) => {
    assert.ok(list.indexOf('./' + f) >= 0, f + ' precached');
    assert.ok(fs.statSync(path.join(root, f)).size < 40000, f + ' under 40 KB');
  });
});
