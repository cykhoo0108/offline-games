// Linked games: Chinese New Year (v1.240.0, js/link-fest.js, js/collect-data.js FESTS 'cny'). With faked local days in
// several years: the window from the table (New Year day to day 15), not a day before or after, cut before Kite Week,
// no festival in a year with no date; the 'days' task (wins on 5 different days); the red packet on the first win of each
// festival day (outside the day cap, also after the task is done, never with Linked games off or the clock behind); its
// pieces and shop price; the Festival Book needs 4 festivals of 5, so an old owner of the 4 stays done.
// Design: offline-apps-design/linked-games/cny/DESIGN.md.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/link.js');
const C = require('../js/collect-data.js');
const D = require('../js/link-data.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day, h) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h || 10);
const fresh = (x) => mem({ 'og.link.v1': Object.assign({ v: 1, on: 1, coins: 0, life: 0 }, x || {}) });
const win = (st, g, d, x) => L.note(st, g, Object.assign({ result: 'win' }, x || {}), at(d));
const X = C.FESTS.filter((x) => x.id === 'cny')[0];

test('data: the date table, 15 days, pieces, Lion hat, Festival Book needs 4', () => {
  assert.ok(X && X.dates && X.len === 15 && X.task === 'days' && X.n === 5 && X.pkt === 2);
  const ys = Object.keys(X.dates).map(Number);
  assert.deepStrictEqual([ys[0], ys[ys.length - 1], ys.length], [2027, 2046, 20]);
  ys.forEach((y) => { assert.match(X.dates[y], /^(01-(2[1-9]|3[01])|02-([01]\d|20))$/, y + ': between 21 Jan and 20 Feb'); });
  assert.strictEqual(X.dates[2027], '02-06');
  assert.strictEqual(X.dates[2034], '02-19', '2034: the leap-month year');
  assert.deepStrictEqual(X.items, ['season.fest.cny', 'cards.back.mandarin', 'pipfarm.field.mandarin']);   // v1.261.0 + Pip Farm
  const back = C.ITEMS.filter((i) => i.id === 'cards.back.mandarin')[0], hat = D.WEAR.filter((w) => w.id === 'avatar.hat.lion')[0];
  assert.ok(back.fest === 'cny' && back.price === 25 && hat.fest === 'cny' && hat.need.fest === 'cny' && hat.price === 20);
  assert.ok(C.ITEMS.some((i) => i.id === 'season.fest.cny' && i.only && !i.price), 'sticker never sold');
  assert.strictEqual(C.BOOK_N, 4);
});

test('calendar: in the window and not outside it, in 3 different years', () => {
  [['2027-02-06', '2027-02-20'], ['2028-01-26', '2028-02-09'], ['2031-01-23', '2031-02-06']].forEach(([a, b]) => {
    const y = +a.slice(0, 4), before = new Date(y, +a.slice(5, 7) - 1, +a.slice(8, 10) - 1), after = new Date(y, +b.slice(5, 7) - 1, +b.slice(8, 10) + 1);
    const iso = (t) => t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    assert.strictEqual(L.festAt(iso(before)), null, iso(before) + ' the day before');
    assert.deepStrictEqual([L.festAt(a).fest.id, L.festAt(a).left, L.festAt(a).end], ['cny', 15, b], a + ' New Year day');
    assert.strictEqual(L.festAt(b).left, 1, b + ' day 15');
    assert.strictEqual(L.festAt(iso(after)), null, iso(after) + ' the day after');
  });
  // Cut the day before Kite Week (1 Mar) where day 15 would run into it.
  assert.deepStrictEqual([L.festAt('2034-02-28').fest.id, L.festAt('2034-02-28').end], ['cny', '2034-02-28']);
  assert.strictEqual(L.festAt('2034-03-01').fest.id, 'kite');
  assert.strictEqual(L.festAt('2045-02-17').end, '2045-02-28');
  // No date in the table: no festival.
  assert.strictEqual(L.festAt('2047-02-01'), null);
  assert.strictEqual(L.festWhen('cny', '2046-03-01'), null);
  assert.deepStrictEqual(L.festWhen('cny', '2027-02-21'), { start: '2028-01-26', end: '2028-02-09' });
  // Home shows it in the window only.
  assert.strictEqual(L.festSeason(fresh(), at('2027-02-05')).now, null);
  assert.strictEqual(L.festSeason(fresh(), at('2027-02-10')).now.id, 'cny');
  assert.strictEqual(L.festSeason(fresh(), at('2028-02-10')).now, null);
});

test('task: wins on 5 different days; the pieces land; a red packet a day', () => {
  const st = fresh();
  let r = win(st, 'klondike', '2027-02-06');
  assert.deepStrictEqual([r.packet, r.season.have], [{ id: 'cny', n: 2 }, 1]);
  r = win(st, 'sudoku', '2027-02-06');
  assert.ok(!r || (!r.packet && !r.season), 'a second win that day: no packet, no count');
  ['2027-02-08', '2027-02-11', '2027-02-15'].forEach((d) => { assert.strictEqual(win(st, 'word', d).packet.n, 2); });
  assert.strictEqual(L.festSeason(st, at('2027-02-15')).now.have, 4);
  assert.ok(L.festSeason(st, at('2027-02-15')).now.packet, 'the banner knows today\u2019s packet is opened');
  assert.ok(!L.festSeason(st, at('2027-02-16')).now.packet);
  r = win(st, 'chess', '2027-02-20');
  assert.ok(r.season.done);
  assert.deepStrictEqual(r.season.got.sort(), ['avatar.hat.lion', 'cards.back.mandarin', 'pipfarm.field.mandarin', 'season.fest.cny']);
  const s = L.read(st);
  assert.strictEqual(s.fy.cny, 2027);
  const pk = s.log.filter((e) => e.k === 'coin' && e.w && e.w[0] === 'packet');
  assert.deepStrictEqual([pk.length, pk.reduce((a, e) => a + e.n, 0)], [5, 10]);
  assert.strictEqual(win(st, 'golf', '2027-02-21').packet, undefined, 'after day 15: no packet');
});

test('red packet: outside the day cap, after the task, never off or with the clock behind', () => {
  const st = fresh();
  const s0 = L.read(st); s0.day = '2027-02-07'; s0.hi = '2027-02-07'; s0.t.coins = D.CAP; st.setItem(L.KEY, JSON.stringify(s0));
  const r = win(st, 'klondike', '2027-02-07');
  assert.strictEqual(r.packet.n, 2, 'the day cap is full: the packet still pays');
  const s1 = L.read(st); s1.fy.cny = 2027; st.setItem(L.KEY, JSON.stringify(s1));
  assert.strictEqual(win(st, 'golf', '2027-02-08').packet.n, 2, 'task done: the packet still comes');
  const again = win(st, 'golf', '2027-02-08');
  assert.ok(!again || !again.packet, 'one packet a day');
  assert.strictEqual(win(st, 'golf', '2027-02-06'), null, 'clock behind: nothing');
  const off = fresh({ on: 0 });
  assert.strictEqual(win(off, 'klondike', '2027-02-07'), null, 'Linked games off: nothing');
  assert.strictEqual(L.read(off).coins, 0);
});

test('next year comes back; out of season the pieces sell at double; the sticker never', () => {
  const st = fresh({ coins: 200, life: 200 });
  const price = (id, d) => L.itemsOf(st, null, at(d)).filter((x) => x.id === id)[0].price;
  assert.strictEqual(price('cards.back.mandarin', '2027-02-10'), 0, 'in season: play for it');
  assert.strictEqual(price('cards.back.mandarin', '2027-04-01'), 50);
  assert.strictEqual(L.buyItem(st, 'season.fest.cny', at('2027-04-01')).ok, false);
  assert.ok(L.buyItem(st, 'cards.back.mandarin', at('2027-04-01')).ok);
  ['2028-01-26', '2028-01-27', '2028-01-28', '2028-01-29'].forEach((d) => win(st, 'word', d));
  assert.deepStrictEqual([L.read(st).fz.y, L.read(st).fz.n], [2028, 4]);
});

test('Festival Book: 4 festivals of 5; an old owner of the 4 stays done; CNY can stand in for one', () => {
  const old = fresh({ own: { 'season.fest.kite': '2027-03-02', 'tiptoe.hazard.rain': '2027-06-02', 'avatar.badge.lantern': '2027-09-02', 'gomoku.stones.snow': '2027-12-16' }, title: 'festbook' });
  let fb = L.setsOf(old).filter((x) => x.id === 'festbook')[0];
  assert.deepStrictEqual([fb.have, fb.need, fb.done], [4, 4, true]);
  assert.strictEqual(L.read(old).title, 'festbook');
  const st = fresh({ own: { 'season.fest.cny': '2027-02-20', 'season.fest.kite': '2027-03-02', 'tiptoe.hazard.rain': '2027-06-02' } });
  fb = L.setsOf(st).filter((x) => x.id === 'festbook')[0];
  assert.deepStrictEqual([fb.have, fb.done], [3, false]);
  const s = L.read(st); s.own['avatar.hat.lion'] = '2027-02-20'; s.own['avatar.badge.lantern'] = '2027-09-02'; st.setItem(L.KEY, JSON.stringify(s));
  fb = L.setsOf(st).filter((x) => x.id === 'festbook')[0];
  assert.deepStrictEqual([fb.have, fb.need, fb.done], [4, 4, true]);
});

test('save cleaning: the days task keeps only dates; p keeps a date', () => {
  const s = L.read(mem({ 'og.link.v1': { v: 1, on: 1, fz: { id: 'cny', y: 2027, n: 3, g: ['2027-02-06', 'x', '2027-02-06', 'grids'], d: '2027-02-06', dn: 1, p: 'nope' } } }));
  assert.deepStrictEqual(s.fz, { id: 'cny', y: 2027, n: 3, g: ['2027-02-06'], d: '2027-02-06', dn: 1, p: '' });
});
