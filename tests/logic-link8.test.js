// Linked games Phase 8 (v1.239.0, js/link-fest.js, js/collect-data.js FESTS): the 4 seasonal festivals. The calendar,
// each task kind and its 5 a day cap, the pieces landing at once, the out-of-season shop at double price, Linked games
// off, the clock rule, next year's Pennies, the Festival Book set and title, the save cleaning, and looks never reaching
// a game's rules. Design: offline-apps-design/linked-games/phase8/NOTES.md.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/link.js');
const C = require('../js/collect-data.js');
const D = require('../js/link-data.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day, h) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h || 10);
const fresh = (coins) => mem({ 'og.link.v1': { v: 1, on: 1, coins: coins || 0, life: coins || 0 } });
const win = (st, g, d, x) => L.note(st, g, Object.assign({ result: 'win' }, x || {}), at(d));
const item = (st, id, d) => L.itemsOf(st, null, at(d)).filter((x) => x.id === id)[0];
const own = (st) => Object.keys(L.read(st).own).sort();

test('data: 4 festivals, 7 days each, every piece is a real item or Pip item', () => {
  // v1.240.0 Chinese New Year is the 5th, on dates from a table (tests/logic-link9.test.js)
  assert.deepStrictEqual(C.FESTS.map((x) => x.id), ['cny', 'kite', 'rain', 'lantern', 'snow']);
  C.FESTS.forEach((x) => {
    if (!x.dates) assert.strictEqual(x.to - x.from + 1, 7, x.id);
    x.items.forEach((id) => { const it = C.ITEMS.filter((i) => i.id === id)[0]; assert.ok(it && it.fest === x.id, id); });
    const w = D.WEAR.filter((i) => i.id === x.wear)[0];
    assert.ok(w && w.fest === x.id && w.need.fest === x.id && w.price, x.wear);
    assert.ok(C.ITEMS.some((i) => i.id === 'season.fest.' + x.id && i.only && !i.price), x.id + ' sticker never sold');
  });
  assert.ok(C.SETS.some((s) => s.id === 'festbook' && s.title === 'Festival Friend'));
  assert.ok(C.SETS.some((s) => s.id === 'weekkeeper' && s.stickers && s.title === 'Week Keeper'));
  assert.strictEqual(C.SETS.filter((s) => s.title === 'Festival Friend').length, 1);
});

test('calendar: the festival on a local day, the next one, edges', () => {
  assert.strictEqual(L.festAt('2027-02-28'), null);
  assert.strictEqual(L.festAt('2027-03-01').fest.id, 'kite');
  assert.strictEqual(L.festAt('2027-03-07').left, 1);
  assert.strictEqual(L.festAt('2027-03-08'), null);
  assert.strictEqual(L.festAt('2027-06-04').fest.id, 'rain');
  assert.strictEqual(L.festAt('2027-09-01').fest.id, 'lantern');
  assert.strictEqual(L.festAt('2026-12-15').fest.id, 'snow');
  assert.strictEqual(L.festAt('2026-12-22'), null);
  assert.deepStrictEqual([L.festNext('2026-12-28').fest.id, L.festNext('2026-12-28').start], ['cny', '2027-02-06']);   // v1.240.0
  assert.deepStrictEqual([L.festNext('2027-02-21').fest.id, L.festNext('2027-02-21').start], ['kite', '2027-03-01']);
  assert.deepStrictEqual([L.festNext('2027-03-03').fest.id, L.festNext('2027-03-03').start], ['rain', '2027-06-01']);
  // the Home view is hidden out of season
  assert.strictEqual(L.festSeason(fresh(), at('2026-12-28')).now, null);
});

test('Kite Week: 5 wins in 3 different groups; a win that would leave the groups short does not count', () => {
  const st = fresh(), d = '2027-03-02';
  ['sudoku', 'sudoku', 'futoshiki'].forEach((g) => win(st, g, d));   // 3 Grids wins
  assert.deepStrictEqual([L.read(st).fz.n, L.read(st).fz.g], [3, ['grids']]);
  win(st, 'calcudoku', d);   // a 4th in Grids would leave 1 win for 2 groups: not counted
  assert.strictEqual(L.read(st).fz.n, 3);
  win(st, 'word', d);
  const r = win(st, 'klondike', d);
  assert.ok(r && r.season && r.season.done, 'done on the 5th');
  assert.deepStrictEqual(r.season.got.sort(), ['avatar.hat.kite', 'cards.back.kite', 'pipparade.garland.kite', 'season.fest.kite']);
  assert.deepStrictEqual(own(st), ['avatar.hat.kite', 'cards.back.kite', 'pipparade.garland.kite', 'season.fest.kite']);
  assert.strictEqual(L.read(st).fy.kite, 2027);
  assert.ok(item(st, 'cards.back.kite', d).open);
  assert.strictEqual(L.festSeason(st, at(d)).now.done, true);
});

test('Rain, Lantern and Snow tasks; at most 5 wins counted a day', () => {
  const st = fresh(), d = '2027-06-02';
  win(st, 'sudoku', d); assert.strictEqual(L.read(st).fz.n, 0, 'Rain counts daily wins only');
  ['sudoku', 'futoshiki', 'calcudoku', 'skyscrapers', 'nonogram', 'codewords'].forEach((g) => win(st, g, d, { daily: true }));
  assert.strictEqual(L.read(st).fy.rain, 2027, 'a plain win does not use the day');
  const s1 = fresh();
  ['sudoku', 'futoshiki', 'calcudoku', 'skyscrapers'].forEach((g) => win(s1, g, d, { daily: true }));
  ['sudoku', 'futoshiki', 'word'].forEach((g) => win(s1, g, d));
  assert.strictEqual(L.read(s1).fz.n, 4);
  const s4 = fresh(), d4 = '2027-09-02';
  ['chess', 'klondike', 'gomoku', 'spider'].forEach((g) => win(s4, g, d4));
  assert.strictEqual(L.read(s4).fz.dn, 4);
  const s5 = fresh();
  ['sudoku', 'word', 'chess', 'klondike', 'golf', 'gomoku'].forEach((g) => win(s5, g, '2027-12-15'));
  assert.deepStrictEqual([L.read(s5).fz.n, L.read(s5).fz.dn], [5, 5], 'at most 5 wins counted a day');
  const s2 = fresh(), d2 = '2027-09-03';
  win(s2, 'sudoku', d2); assert.strictEqual(L.read(s2).fz.n, 0, 'Lantern: card or two-player games only');
  ['chess', 'klondike', 'gomoku', 'spider', 'golf'].forEach((g) => win(s2, g, d2));
  assert.ok(L.read(s2).own['xiangqi.board.lantern'] && L.read(s2).own['avatar.badge.lantern']);
  const s3 = fresh(), d3 = '2027-12-16';
  ['sudoku', 'sudoku', 'word', 'word', 'chess'].forEach((g) => win(s3, g, d3));
  assert.deepStrictEqual([L.read(s3).fz.n, L.read(s3).fz.g], [3, ['sudoku', 'word', 'chess']], 'Snow: one a game');
  ['klondike', 'golf', 'gomoku', 'tiptoe'].forEach((g) => win(s3, g, '2027-12-17'));
  assert.ok(L.read(s3).own['gomoku.stones.snow'] && L.read(s3).own['avatar.coat.snow']);
});

test('out of season: double price in the shop; in season: not for sale; stickers never', () => {
  const st = fresh(200);
  const out = item(st, 'gomoku.stones.snow', '2027-03-03');
  assert.deepStrictEqual([out.price, out.canBuy], [50, true]);
  const inn = item(st, 'cards.back.kite', '2027-03-03');
  assert.deepStrictEqual([inn.price, inn.canBuy, inn.why], [0, false, 'season']);
  assert.deepStrictEqual(L.buyItem(st, 'cards.back.kite', at('2027-03-03')), { ok: false, why: 'season' });
  assert.strictEqual(L.buyItem(st, 'season.fest.kite', at('2027-04-03')).ok, false);
  assert.strictEqual(L.buyItem(st, 'gomoku.stones.snow', at('2027-03-03')).coins, 150);
  const w = L.wardrobe(L.read(st)).filter((x) => x.id === 'avatar.badge.lantern')[0];
  assert.strictEqual(w.price, 40);
  assert.strictEqual(L.buyWear(st, 'avatar.badge.lantern', at('2027-03-03')).ok, true);
  assert.strictEqual(L.read(st).coins, 110);
  assert.strictEqual(L.buyWear(st, 'avatar.hat.kite', at('2027-03-03')).why, 'season');
});

test('Linked games off: nothing counts, no banner, no shop; owned pieces stay', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 0, coins: 200, life: 200, own: { 'cards.back.kite': '2027-03-02' } } });
  ['sudoku', 'word', 'klondike', 'chess', 'gomoku'].forEach((g) => win(st, g, '2027-03-03'));
  assert.strictEqual(L.read(st).fz.n, 0);
  assert.strictEqual(L.festSeason(st, at('2027-03-03')).on, false);
  assert.strictEqual(L.buyItem(st, 'gomoku.stones.snow', at('2027-03-03')).why, 'off');
  assert.ok(item(st, 'cards.back.kite', '2027-03-03').open);
});

test('clock: a day before the latest day seen counts nothing and hides the banner; a new year starts at 0', () => {
  const st = fresh();
  win(st, 'sudoku', '2027-03-05'); win(st, 'word', '2027-03-05');
  assert.strictEqual(L.read(st).fz.n, 2);
  win(st, 'klondike', '2027-03-02');   // clock set back
  assert.strictEqual(L.read(st).fz.n, 2);
  assert.strictEqual(L.festSeason(st, at('2027-03-02')).clock, true);
  win(st, 'sudoku', '2028-03-02');
  assert.deepStrictEqual([L.read(st).fz.y, L.read(st).fz.n], [2028, 1]);
});

test('next year: done again with every piece owned pays FEST_PAY once', () => {
  const K = C.FESTS.filter((x) => x.id === 'kite')[0], pieces = {}; K.items.concat([K.wear]).forEach((id) => { pieces[id] = '2027-03-02'; });
  const st = mem({ 'og.link.v1': { v: 1, on: 1, coins: 0, life: 0, own: pieces, fy: { kite: 2027 } } });
  ['sudoku', 'word', 'klondike', 'chess'].forEach((g) => win(st, g, '2028-03-02'));
  const r = win(st, 'gomoku', '2028-03-02');
  assert.ok(r.season.done && !r.season.got.length && r.season.coins === C.FEST_PAY);
  assert.strictEqual(L.read(st).fy.kite, 2028);
  assert.strictEqual(win(st, 'golf', '2028-03-03').season, undefined, 'once a year');
});

test('Festival Book: one piece of each festival, earned or bought, gives Festival Friend', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1, coins: 0, life: 0, own: { 'season.fest.kite': '2027-03-02', 'tiptoe.hazard.rain': '2027-06-02', 'avatar.badge.lantern': '2027-09-02' } } });
  let fb = L.setsOf(st).filter((x) => x.id === 'festbook')[0];
  assert.deepStrictEqual([fb.have, fb.need, fb.done], [3, 4, false]);
  assert.ok(!L.setTitle(st, 'festbook'));
  const s = L.read(st); s.own['gomoku.stones.snow'] = '2027-12-16'; st.setItem(L.KEY, JSON.stringify(s));
  fb = L.setsOf(st).filter((x) => x.id === 'festbook')[0];
  assert.ok(fb.done);
  assert.ok(L.setTitle(st, 'festbook'));
});

test('save cleaning: fz and fy keep only sound values', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1, fz: { id: 'kite', y: 2027, n: 99, g: ['grids', 'nope', 'grids'], d: 'x', dn: 9 }, fy: { kite: 2027, rain: 'x', bogus: 2027 } } });
  const s = L.read(st);
  assert.deepStrictEqual(s.fz, { id: 'kite', y: 2027, n: 5, g: ['grids'], d: '', dn: 5, p: '' });
  assert.deepStrictEqual(s.fy, { kite: 2027 });
  const bad = L.read(mem({ 'og.link.v1': { v: 1, fz: { id: 'nope', y: 2027 } } }));
  assert.strictEqual(bad.fz.id, '');
});

test('looks only: no game rules file names a festival look', () => {
  const R = path.join(__dirname, '..', 'games');
  [['gomoku', 'gomoku.js'], ['xiangqi', 'xiangqi.js'], ['tiptoe', 'tiptoe.js']].forEach(([g, f]) => {
    const p = path.join(R, g, f);
    if (!fs.existsSync(p)) return;
    assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /snow|lantern|rain(drop)?s?\b|kite/i, f);
  });
  const css = ['css/looks8.css', 'games/gomoku/gomoku-looks.css', 'games/xiangqi/xiangqi-looks.css'].map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('');
  assert.doesNotMatch(css, /url\((?!"data:)/, 'no file or web url');
});
