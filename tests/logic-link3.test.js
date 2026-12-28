// Linked games Phase 3 (v1.227.0, js/link-week.js): the Weekly Tour, the day streak and freezes, Pip hint tokens, the
// switch pausing all of it, and the save cleaning. Design: offline-apps-design/linked-games/phase3/NOTES.md.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/link.js');
const D = require('../js/link-data.js');

function mem(init) {
  const d = Object.assign({}, init || {});
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day, h) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h || 10);
const MON = '2026-12-28', TUE = '2026-12-29', SUN = '2027-01-03', NEXT = '2027-01-04';
const rich = (st, coins, day) => { const s = L.read(st); s.coins = coins; s.day = s.hi = day || MON; st.setItem(L.KEY, JSON.stringify(s)); };
// A record that matches tour task t (a win, the daily when it needs one, the extra it needs).
function recFor(t) {
  const id = t.st ? t.st[0] : L.PAGE_OF[t.pg][0], g = L.BY_ID[id], sid = id === 'hidden' ? 'hidden-div' : id;
  const r = { result: 'win', daily: !!t.d, extra: t.x ? { [t.x[0]]: t.x[1] } : {} };
  return [g ? sid : id, r];
}

test('week key: ISO weeks, Monday start; days left counts today', () => {
  assert.equal(L.weekKey('2026-12-28'), '2026-W53');
  assert.equal(L.weekKey('2027-01-03'), '2026-W53');
  assert.equal(L.weekKey('2027-01-04'), '2027-W01');
  assert.equal(L.weekKey('2025-12-29'), '2026-W01');
  assert.equal(L.weekKey('2021-01-03'), '2020-W53');
  assert.equal(L.daysLeft(MON), 7); assert.equal(L.daysLeft(SUN), 1);
});

test('tour data: 4 tasks a page, ids unique, every game and go page exists', () => {
  const ids = new Set();
  for (const t of D.TOUR) {
    assert.ok(!ids.has(t.id), t.id); ids.add(t.id);
    assert.ok(L.PAGE_OF[t.page], t.id);
    (t.st || []).forEach((s) => assert.ok(L.BY_STATS[s] && L.BY_STATS[s].page === t.page, t.id + ' ' + s));
    if (t.pg) assert.equal(t.pg, t.page);
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'games', t.go, 'index.html')), t.go);
  }
  // 4 tasks a page; Two players has 6 since v1.248.0 (Solve 3 Chinese Chess puzzles, v1.246.0; Solve 3 Chess puzzles).
  D.PAGES.forEach((p) => assert.equal(D.TOUR.filter((t) => t.page === p.id).length, p.id === 'two' ? 6 : 4, p.id));
});

test('tour pick: 5 tasks from 5 different pages, the same all week, new next week', () => {
  const seen = new Set();
  for (let y = 2026; y <= 2028; y++) for (let w = 1; w <= 52; w++) {
    const k = y + '-W' + String(w).padStart(2, '0'), a = L.tourTasks(k, -1);
    assert.equal(a.length, 5);
    assert.equal(new Set(a.map((t) => t.page)).size, 5, k);
    assert.deepEqual(L.tourTasks(k, -1), a, 'stable');
    a.forEach((t) => seen.add(t.id));
  }
  assert.ok(seen.size >= 28, 'most tasks come up: ' + seen.size);
  assert.notDeepEqual(L.weekOf(L.fresh(), at(MON)).rows.map((r) => r.id), L.weekOf(L.fresh(), at(NEXT)).rows.map((r) => r.id));
});

test('tour: a matching win ticks its task, +2 each outside the day cap, +10 once for all 5', () => {
  const st = mem(), list = L.tourTasks(L.weekKey(MON), -1);
  rich(st, 0); const s0 = L.read(st); s0.t.coins = 20; st.setItem(L.KEY, JSON.stringify(s0));   // the day cap is full
  let total = 0;
  list.forEach((t, k) => {
    const [id, r] = recFor(t);
    for (let i = 0; i < (t.n || 1); i++) {
      const before = L.read(st).coins, out = L.note(st, id, r, at(MON));
      const got = L.read(st).coins - before;
      if (i < (t.n || 1) - 1) { assert.equal(L.weekOf(L.read(st), at(MON)).rows[k].done, false, t.id + ' not yet'); continue; }
      assert.ok(out && out.tour.indexOf(t.id) >= 0, t.id);
      total += got;
    }
  });
  const w = L.weekOf(L.read(st), at(MON));
  assert.equal(w.done, 5); assert.ok(w.all);
  assert.ok(total >= 5 * 2 + 10, 'tour pays ' + total);
  const log = L.read(st).log;
  assert.equal(log.filter((e) => e.k === 'tour').length, 5);
  assert.equal(log.filter((e) => e.k === 'tourall').length, 1);
  const [id, r] = recFor(list[0]);
  const again = L.note(st, id, r, at(TUE));
  assert.ok(!again || !again.tour.length, 'done tasks do not pay again');
});

test('tour: near misses do not tick (a loss, not the daily, too many guesses, another game)', () => {
  const daily = D.TOUR.find((t) => t.d), word = D.TOUR.find((t) => t.x);
  assert.equal(L.tourMatches(daily, daily.st[0], { result: 'win' }), false);
  assert.equal(L.tourMatches(daily, daily.st[0], { result: 'loss', daily: true }), false);
  assert.equal(L.tourMatches(daily, daily.st[0], { result: 'win', daily: true }), true);
  assert.equal(L.tourMatches(word, 'word', { result: 'win', extra: { guesses: 5 } }), false);
  assert.equal(L.tourMatches(word, 'word', { result: 'win', extra: { guesses: 3 } }), true);
  assert.equal(L.tourMatches(word, 'hive', { result: 'win', extra: { guesses: 3 } }), false);
  const pg = D.TOUR.find((t) => t.pg === 'maths');
  assert.equal(L.tourMatches(pg, 'hidden-mul', { result: 'win' }), true);
  assert.equal(L.tourMatches(pg, 'sudoku', { result: 'win' }), false);
});

test('tour: a new week starts fresh', () => {
  const st = mem(), t = L.tourTasks(L.weekKey(MON), -1)[0], [id, r] = recFor(t);
  for (let i = 0; i < (t.n || 1); i++) L.note(st, id, r, at(MON));
  assert.equal(L.weekOf(L.read(st), at(MON)).done, 1);
  assert.equal(L.weekOf(L.read(st), at(NEXT)).done, 0, 'shown fresh before any win');
  L.note(st, 'golf', { result: 'loss' }, at(NEXT));
  L.note(st, 'chess', { result: 'end' }, at(NEXT));
  assert.equal(L.read(st).tour.w, L.weekKey(MON), 'a non-win does not touch the tour');
});

test('tour re-roll: 4 Pennies, one a week, not on a done task, swaps to the next task of the page', () => {
  const st = mem(), w = L.weekKey(MON), base = L.tourTasks(w, -1);
  assert.equal(L.reroll(st, 0, at(MON)).why, 'coins');
  rich(st, 10);
  const r = L.reroll(st, 1, at(MON));
  assert.ok(r.ok); assert.equal(L.read(st).coins, 6);
  const now = L.weekOf(L.read(st), at(MON)).rows;
  assert.notEqual(now[1].id, base[1].id); assert.equal(now[1].page, base[1].page);
  assert.equal(now[0].id, base[0].id);
  assert.equal(L.reroll(st, 2, at(MON)).why, 'used');
  assert.equal(L.read(st).log.slice(-1)[0].k, 'reroll');
  // a done task can not be swapped; next week the re-roll is back
  const st2 = mem(); rich(st2, 10);
  const [id, rr] = recFor(base[0]);
  for (let i = 0; i < (base[0].n || 1); i++) L.note(st2, id, rr, at(MON));
  assert.equal(L.reroll(st2, 0, at(MON)).why, 'done');
  assert.ok(L.reroll(st, 0, at(NEXT)).ok, 'a new week');
  assert.equal(L.reroll(st, 9, at(NEXT)).why, 'slot');
});

test('streak: a day with a win or finished game counts; a loss neither counts nor breaks it', () => {
  const st = mem();
  L.note(st, 'golf', { result: 'win' }, at('2026-12-20'));
  L.note(st, 'chess', { result: 'end' }, at('2026-12-21'));
  L.note(st, 'golf', { result: 'loss' }, at('2026-12-22'));
  L.note(st, 'golf', { result: 'win' }, at('2026-12-22'));
  L.note(st, 'golf', { result: 'win' }, at('2026-12-22'));
  let s = L.read(st);
  assert.equal(s.streak.n, 3); assert.equal(s.streak.last, '2026-12-22');
  assert.equal(L.streakOf(s, at('2026-12-22')).state, 'today');
  assert.equal(L.streakOf(s, at('2026-12-23')).state, 'keep');
  assert.equal(L.streakOf(s, at('2026-12-24')).state, 'lost');
  assert.equal(L.streakOf(s, at('2026-12-24')).n, 0);
  L.note(st, 'golf', { result: 'win' }, at('2026-12-24'));
  s = L.read(st);
  assert.equal(s.streak.n, 1, 'a missed day with no freeze starts again'); assert.equal(s.streak.best, 3);
});

test('streak: day 7 and day 14 pay +5 (inside the day cap)', () => {
  const st = mem();
  for (let i = 0; i < 14; i++) L.note(st, 'golf', { result: 'win' }, at(L.addDays('2026-11-01', i)));
  const s = L.read(st), pays = s.log.filter((e) => e.k === 'streak');
  assert.equal(s.streak.n, 14);
  assert.deepEqual(pays.map((e) => e.n), [5, 5]);
  assert.equal(L.streakOf(s, at(L.addDays('2026-11-01', 13))).next, 7);
  // at the cap the streak pay is cut like other play pays
  const st2 = mem();
  for (let i = 0; i < 6; i++) L.note(st2, 'golf', { result: 'win' }, at(L.addDays('2026-11-01', i)));
  const s2 = L.read(st2); s2.day = s2.hi = '2026-11-07'; s2.t = L.clean({ v: 1 }).t; s2.t.coins = 20; s2.t.win = ['golf']; st2.setItem(L.KEY, JSON.stringify(s2));
  L.note(st2, 'golf', { result: 'win' }, at('2026-11-07'));
  assert.equal(L.read(st2).streak.n, 7);
  assert.equal(L.read(st2).log.filter((e) => e.k === 'streak').length, 0);
});

test('freeze: 8 Pennies, hold 2; saves missed days at the next win, one each', () => {
  const st = mem();
  assert.equal(L.buyFreeze(st, at(MON)).why, 'coins');
  rich(st, 30);
  assert.ok(L.buyFreeze(st, at(MON)).ok); assert.ok(L.buyFreeze(st, at(MON)).ok);
  assert.equal(L.buyFreeze(st, at(MON)).why, 'full');
  assert.equal(L.read(st).coins, 14);
  L.note(st, 'golf', { result: 'win' }, at(MON));
  L.note(st, 'golf', { result: 'win' }, at(TUE));
  assert.equal(L.streakOf(L.read(st), at('2026-12-31')).state, 'ice', '1 missed day, 2 freezes');
  L.note(st, 'golf', { result: 'win' }, at('2026-12-31'));
  let s = L.read(st);
  assert.equal(s.streak.n, 3); assert.equal(s.streak.frz, 1); assert.deepEqual(s.streak.ice, ['2026-12-30']);
  const row = L.streakOf(s, at('2026-12-31')).days;
  assert.ok(row.find((x) => x.d === '2026-12-30').ice); assert.ok(row[6].on && row[6].now);
  // 2 missed days, 1 freeze: it starts again and the freeze stays
  L.note(st, 'golf', { result: 'win' }, at('2027-01-03'));
  s = L.read(st);
  assert.equal(s.streak.n, 1); assert.equal(s.streak.frz, 1);
});

test('switch off pauses: no tour ticks, no streak days, no spends; on again skips the off days', () => {
  const st = mem(); rich(st, 30, '2026-12-20');
  L.note(st, 'golf', { result: 'win' }, at('2026-12-20'));
  L.note(st, 'golf', { result: 'win' }, at('2026-12-21'));
  assert.ok(L.setOn(st, false, at('2026-12-21')));
  assert.equal(L.note(st, 'golf', { result: 'win' }, at('2026-12-23')), null);
  assert.equal(L.buyFreeze(st, at('2026-12-23')).why, 'off');
  assert.equal(L.buyHint(st, at('2026-12-23')).why, 'off');
  assert.equal(L.reroll(st, 0, at('2026-12-23')).why, 'off');
  assert.equal(L.streakOf(L.read(st), at('2026-12-25')).state, 'keep', 'paused, not lost');
  assert.ok(L.setOn(st, true, at('2026-12-26')));
  const s = L.read(st);
  assert.equal(s.on, 1); assert.equal(s.streak.off, ''); assert.equal(s.streak.last, '2026-12-25');
  L.note(st, 'golf', { result: 'win' }, at('2026-12-26'));
  assert.equal(L.read(st).streak.n, 3, 'the streak goes on');
  assert.equal(L.read(st).coins, 30 + 5 + 1 + 1 + 1 + (L.read(st).log.filter((e) => e.k === 'tour').length * 2), 'the off win paid nothing');
});

test('pip hint: 2 Pennies, 3 buys a day, hold 9; used only in the 4 grids, never when off', () => {
  const st = mem(); rich(st, 100);
  for (let i = 0; i < 3; i++) assert.ok(L.buyHint(st, at(MON)).ok);
  assert.equal(L.buyHint(st, at(MON)).why, 'cap');
  assert.equal(L.read(st).coins, 94); assert.equal(L.hints(st), 3);
  for (let d = 1; d <= 3; d++) for (let i = 0; i < 3; i++) L.buyHint(st, at(L.addDays(MON, d)));
  assert.equal(L.read(st).hint, 9);
  assert.equal(L.buyHint(st, at(L.addDays(MON, 4))).why, 'full');
  assert.equal(L.useHint(st, 'golf', at(MON)).why, 'game');
  const u = L.useHint(st, 'calcudoku', at(L.addDays(MON, 4)));
  assert.ok(u.ok); assert.equal(u.left, 8);
  L.setOn(st, false, at(L.addDays(MON, 4)));
  assert.equal(L.hints(st), 0, 'the button hides');
  assert.equal(L.useHint(st, 'sudoku', at(L.addDays(MON, 4))).why, 'off');
  L.setOn(st, true, at(L.addDays(MON, 4)));
  assert.equal(L.hints(st), 8, 'kept');
  const st2 = mem();
  assert.equal(L.useHint(st2, 'sudoku', at(MON)).why, 'none');
});

test('clean: bad Phase 3 fields read safe', () => {
  const s = L.clean({ v: 1, tour: { w: 'x', p: [1] }, streak: { n: -3, best: 'a', last: 'nope', frz: 99, days: ['bad', '2026-12-01'] }, hint: 1e9, t: { hbuy: 50 } });
  assert.equal(s.tour, null);
  assert.equal(s.streak.n, 0); assert.equal(s.streak.frz, D.FREEZE_MAX); assert.deepEqual(s.streak.days, ['2026-12-01']);
  assert.equal(s.hint, D.HINT_MAX); assert.equal(s.t.hbuy, D.HINT_BUY);
  const t = L.clean({ v: 1, tour: { w: '2026-W53', p: [1, 2, 'x', -1, 500], done: [1, 0, 0, 0, 0], rr: 7, all: 1 } }).tour;
  assert.deepEqual(t.p, [1, 2, 0, 0, 99]); assert.equal(t.rr, -1); assert.equal(t.all, 0, 'all needs every task done');
  assert.deepEqual(Object.keys(L.clean(JSON.parse(JSON.stringify(L.fresh())))).sort(), Object.keys(L.fresh()).sort());
});

test('every page that loads js/link.js loads js/link-week.js right after it', () => {
  const root = path.join(__dirname, '..');
  const pages = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.name === 'node_modules' || f.name === 'tests' || f.name.startsWith('.')) continue;
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p); else if (f.name.endsWith('.html')) pages.push(p);
    }
  })(root);
  let n = 0;
  for (const p of pages) {
    const h = fs.readFileSync(p, 'utf8');
    if (!/js\/link\.js"/.test(h)) continue;
    n++;
    assert.match(h, /js\/link\.js"><\/script>\s*<script (?:defer )?src="[./]*js\/link-week\.js"><\/script>/, path.relative(root, p));
  }
  assert.ok(n > 40, n + ' pages');
});
