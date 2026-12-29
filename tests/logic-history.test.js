// History (v1.252.0, js/history.js; og.link.v1 hx and hm in js/link.js; og.stats.v1 best.at in js/stats.js).
// The migration from a v1.251 save keeps every stamp, Penny and item; milestones passed before read 'b' (Before history);
// new Town builds and milestones get their day; rows come newest first; the filter; the "You got" card's rows.
// Design: offline-apps-design/new-ideas/reward-loop/DESIGN.md.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/link.js');
const H = require('../js/history.js');
const Stats = require('../js/stats.js');
const ROOT = path.join(__dirname, '..');

function mem(init) {
  const d = Object.assign({}, init || {});
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day, h) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h || 10);

// A v1.251.5 save as the app wrote it: no hx, no hm. 140 earned, 60 spent; Sudoku built and lit up; one look; a found link.
function oldSave() {
  const s = L.fresh();
  delete s.hx; delete s.hm;
  s.coins = 80; s.life = 140; s.day = '2026-12-20'; s.hi = '2026-12-20';
  s.stamps = { sudoku: '2026-12-10', word: '2026-12-12', klondike: '2026-12-15' };
  s.town = { sudoku: 2, word: 1 };
  s.pd = { sudoku: 6, word: 2 };
  s.own = { 'xiangqi.pieces.modern': '2026-12-14', 'avatar.hat.chef': '2026-12-16' };
  s.seq = 3;
  s.log = [{ s: 1, d: '2026-12-10', k: 'stamp', g: 'sudoku', n: 5 }, { s: 2, d: '2026-12-18', k: 'build', g: 'word', n: -30 }, { s: 3, d: '2026-12-20', k: 'coin', g: 'word', n: 1 }];
  return s;
}

test('migration: an old save keeps every stamp, Penny and item; milestones passed read Before history', () => {
  const old = oldSave(), st = mem({ 'og.link.v1': JSON.stringify(old) });
  const s = L.read(st);
  assert.deepEqual(s.stamps, old.stamps);
  assert.equal(s.coins, 80); assert.equal(s.life, 140);
  assert.deepEqual(s.town, old.town);
  assert.deepEqual(s.own, old.own);
  assert.deepEqual(s.hm, { e50: 'b', e100: 'b', s50: 'b' });
  assert.deepEqual(s.hx, [{ d: '2026-12-18', k: 'build', g: 'word', n: 0 }], 'the old log\'s build keeps its day');
  // Written back and read again: the same (the migration runs once, nothing doubles).
  L.write(st, s);
  const again = L.read(st);
  assert.deepEqual(again.hm, s.hm); assert.deepEqual(again.hx, s.hx); assert.deepEqual(again.stamps, old.stamps); assert.equal(again.coins, 80);
});

test('new milestones and Town builds get their day', () => {
  const st = mem({ 'og.link.v1': JSON.stringify(oldSave()) });
  L.write(st, L.read(st));
  const r = L.build(st, 'word', at('2026-12-29'));   // Word: stage 1 -> 2 needs 5 play days; it has 2
  assert.equal(r.ok, false);
  const r2 = L.build(st, 'klondike', at('2026-12-29'));   // build Klondike's lot: 30, spent 60 -> 90
  assert.ok(r2.ok, JSON.stringify(r2));
  const s = L.read(st);
  assert.equal(s.coins, 50);
  assert.deepEqual(s.hx[s.hx.length - 1], { d: '2026-12-29', k: 'build', g: 'klondike', n: 1 });
  assert.equal(s.hm.s50, 'b', 'a milestone passed before stays Before history');
  assert.equal(s.hm.e100, 'b');
  // Earn past 250: dated the day it happened (a first win of the day pays and logs).
  s.coins = 249; s.life = 249; L.write(st, s);
  L.note(st, 'sudoku', { result: 'win' }, at('2026-12-30'));
  assert.equal(L.read(st).hm.e250, '2026-12-30');
  Stats._setStorage(st);
  try { Stats.record('sudoku', { result: 'win', level: 'easy', timeMs: 200000 }, at('2026-12-30')); } finally { Stats._setStorage(null); }
  const stats = JSON.parse(st.getItem('og.stats.v1'));
  assert.equal(stats.games.sudoku.best.easy.at, '2026-12-30', 'a new best keeps its day');
});

test('a fresh save: no milestones, empty history', () => {
  const s = L.read(mem());
  assert.deepEqual(s.hm, {}); assert.deepEqual(s.hx, []);
  const h = H.build(s, { f: {} }, null);
  assert.deepEqual(h, { rows: [], before: [], games: [] });
});

test('the timeline: newest first, by day, filter by game, Before history', () => {
  const st = mem({ 'og.link.v1': JSON.stringify(oldSave()) });
  const s = L.read(st);
  s.hx.push({ d: '2026-12-29', k: 'build', g: 'sudoku', n: 2 });
  const stats = { v: 1, games: { sudoku: { best: { easy: { timeMs: 192000, at: '2026-12-29' }, medium: { timeMs: 400000 } } } } };
  const h = H.build(s, { v: 1, f: {} }, stats);
  const days = h.rows.map((r) => r.d);
  assert.deepEqual(days, days.slice().sort().reverse(), 'newest first');
  assert.equal(h.rows[0].d, '2026-12-29');
  assert.ok(h.rows.some((r) => r.text === 'Stamp: Sudoku' && r.d === '2026-12-10'));
  assert.ok(h.rows.some((r) => r.text === 'Lit up Sudoku\u2019s lot'));
  assert.ok(h.rows.some((r) => r.text === 'New best: Sudoku Easy' && r.sub === 'Time 03:12'));
  assert.ok(h.rows.some((r) => r.text === 'Got Chef hat'));
  // Before history: Sudoku's first stage (2 stages, 1 dated) and Word's dated-without-stage build count once each;
  // the Penny milestones and the old Medium best.
  const bt = h.before.map((r) => r.text);
  assert.ok(bt.includes('1 Town stage built'), bt.join('|'));
  assert.ok(bt.includes('Earned 100 Pip Pennies') && bt.includes('Spent 50 Pip Pennies'));
  assert.ok(bt.includes('1 best score or time'));
  const only = H.filter(h, 'sudoku');
  assert.ok(only.rows.length >= 3 && only.rows.every((r) => r.g === 'sudoku'));
  assert.ok(H.filter(h, 'word').rows.every((r) => r.g === 'word'));
  assert.deepEqual(H.days(h.rows, '2026-12-29').slice(0, 1).map((x) => x.label), ['Today']);
  assert.equal(H.label('2026-12-21', '2026-12-29'), 'Mon 21 Dec');
  assert.equal(H.label('2025-12-21', '2026-12-29'), 'Sun 21 Dec 2025');
  assert.ok(h.games.includes('sudoku') && h.games.includes('klondike'));
});

test('a bad hx or hm reads clean', () => {
  const s = oldSave();
  s.hx = [{ d: 'x', k: 'build', g: 'sudoku', n: 1 }, { d: '2026-12-01', k: 'nope', g: 'sudoku', n: 1 }, null, { d: '2026-12-02', k: 'build', g: 'sudoku', n: 1 }];
  s.hm = { e100: '2026-12-03', bad: 'b', s50: 'later' };
  const c = L.clean(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(c.hx, [{ d: '2026-12-02', k: 'build', g: 'sudoku', n: 1 }]);
  assert.deepEqual(c.hm, { e100: '2026-12-03' });
});

test('pages: the Passport loads History, the hub bar is on the Passport and Pip Town, Home\'s chip opens the stamps', () => {
  const pp = fs.readFileSync(path.join(ROOT, 'passport/index.html'), 'utf8');
  assert.ok(/js\/history\.js/.test(pp) && /js\/history-ui\.js/.test(pp) && /id="pp-tab-h"/.test(pp) && /class="hub"/.test(pp));
  assert.ok(pp.indexOf('id="pp-page"') < pp.indexOf('id="pw-tour"'), 'the stamp book comes before the Weekly Tour');
  const tw = fs.readFileSync(path.join(ROOT, 'town/index.html'), 'utf8');
  assert.ok(/class="hub hub-tw"/.test(tw) && /passport\/#history/.test(tw));
  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(/id="ln-chip" href="passport\/#stamps"/.test(home));
  // The "You got" card is on every game page that loads the Passport files.
  for (const id of fs.readdirSync(path.join(ROOT, 'games'))) {
    const f = path.join(ROOT, 'games', id, 'index.html');
    if (!fs.existsSync(f)) continue;
    const html = fs.readFileSync(f, 'utf8');
    if (!/js\/link\.js/.test(html)) continue;
    assert.ok(/js\/link-ui\.js/.test(html) && /js\/link-toast\.js/.test(html) && /css\/rewards\.css/.test(html), id);
  }
});
