// Linked games Phase 5.1 (v1.230.0, js/link-collect.js, js/link-town.js, js/link-data.js, js/collect-data.js): early modes
// (bought in their game, once a stage or world, the Modes tiles), Try it once today (one locked look a day, looks only),
// free Pip Town stages from big wins (1 a week, one held, days still needed), the 3 new missed-daily games, the save
// cleaning, and Linked games off. Design: offline-apps-design/linked-games/phase5-1/NOTES.md.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/link.js');
const C = require('../js/collect-data.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const at = (day, h) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), h || 10);
const MON = '2026-12-28';
const set = (st, f) => { const s = L.read(st); f(s); st.setItem(L.KEY, JSON.stringify(s)); };
const rich = (n) => { const st = mem(); set(st, (s) => { s.coins = n; }); return st; };

test('data: three early modes, prices from the design, try kinds are looks only', () => {
  assert.deepStrictEqual(C.MODES.map((m) => [m.game, m.price, m.per]), [['bugpath', 30, 'stage'], ['pipparade', 40, 'world'], ['pipswap', 30, 'world']]);
  for (const m of C.MODES) assert.strictEqual(m.id, m.game + '.mode.early');
  assert.ok(C.TRY_KINDS.indexOf('map') < 0 && C.TRY_KINDS.indexOf('mode') < 0);
  assert.deepStrictEqual(L.DATA.LATE_GAMES.slice(5), ['nonogram', 'codewords', 'letters']);
  for (const g of L.DATA.LATE_GAMES) assert.ok(L.BY_ID[g], g);
});

test('early modes: buy once a key, price, off, clock, bad keys', () => {
  const st = rich(100);
  assert.deepStrictEqual(L.buyEarly(st, 'bugpath', 4, at(MON)), { ok: true, coins: 70 });
  assert.strictEqual(L.buyEarly(st, 'bugpath', 4, at(MON)).why, 'own');
  assert.ok(L.earlyHas(st, 'bugpath', 4));
  assert.ok(!L.earlyHas(st, 'bugpath', 5));
  assert.ok(!L.earlyHas(st, 'pipswap', 4));
  assert.strictEqual(L.buyEarly(st, 'pipparade', 1, at(MON)).coins, 30);
  assert.strictEqual(L.buyEarly(st, 'pipswap', 2, at(MON)).coins, 0);
  assert.strictEqual(L.buyEarly(st, 'pipswap', 3, at(MON)).why, 'coins');
  assert.strictEqual(L.buyEarly(st, 'chess', 1, at(MON)).why, 'game');
  assert.strictEqual(L.buyEarly(st, 'pipswap', 10, at(MON)).why, 'key');
  assert.strictEqual(L.buyEarly(st, 'pipswap', '2', at(MON)).why, 'key');
  assert.strictEqual(L.buyEarly(st, 'pipswap', 1.5, at(MON)).why, 'key');
  set(st, (s) => { s.coins = 99; });
  assert.strictEqual(L.buyEarly(st, 'bugpath', 6, at('2026-12-27')).why, 'clock');
  L.setOn(st, false);
  assert.strictEqual(L.buyEarly(st, 'bugpath', 6, at(MON)).why, 'off');
  assert.ok(L.earlyHas(st, 'bugpath', 4), 'what you opened stays open with off');
  assert.deepStrictEqual(L.earlyList(st, 'bugpath'), [4]);
});

test('early modes: Modes tiles read Owned once used, never Ready, not in items or sets', () => {
  const st = rich(100);
  let ms = L.modesOf(st);
  assert.deepStrictEqual(ms.map((m) => [m.id, m.own, m.used, m.ready]), [['bugpath.mode.early', false, 0, false], ['pipparade.mode.early', false, 0, false], ['pipswap.mode.early', false, 0, false]]);
  L.buyEarly(st, 'bugpath', 1); L.buyEarly(st, 'bugpath', 2);
  ms = L.modesOf(st);
  assert.strictEqual(ms[0].own, true); assert.strictEqual(ms[0].used, 2);
  assert.strictEqual(L.itemOf(st, 'bugpath.mode.early').used, 2);
  assert.ok(!L.itemsOf(st).some((x) => x.early));   // v1.233.0 gated modes are items (kind mode), early modes are not
  const before = L.readyCount(st);
  assert.strictEqual(before, 0);
  assert.strictEqual(L.claimItem(st, 'bugpath.mode.early').why, 'item');
  assert.strictEqual(L.buyItem(st, 'bugpath.mode.early').why, 'item');
});

test('try it once today: one locked look a day, looks only, picks up again until done', () => {
  const st = mem();
  assert.strictEqual(L.tryLook(st, 'piprails.map.shores', at(MON)).why, 'kind');
  assert.strictEqual(L.tryLook(st, 'chess.board.classic', at(MON)).why, 'open');
  assert.strictEqual(L.tryLook(st, 'nope.board.x', at(MON)).why, 'item');
  assert.deepStrictEqual(L.tryState(st, at(MON)).can, true);
  assert.deepStrictEqual(L.tryLook(st, 'chess.board.marble', at(MON)), { ok: true });
  assert.deepStrictEqual(L.tryLook(st, 'chess.board.marble', at(MON)), { ok: true, again: true });
  assert.strictEqual(L.tryLook(st, 'gomoku.board.bamboo', at(MON)).why, 'used');
  let t = L.tryState(st, at(MON));
  assert.deepStrictEqual([t.id, t.done, t.can], ['chess.board.marble', false, false]);
  assert.strictEqual(L.tryEnd(st, at(MON)), true);
  assert.strictEqual(L.tryEnd(st, at(MON)), false);
  assert.strictEqual(L.tryLook(st, 'chess.board.marble', at(MON)).why, 'used');
  assert.ok(!L.lookOpen(st, 'chess.board.marble'), 'a try never opens the look');
  // the next day: a new try
  assert.strictEqual(L.tryState(st, at('2026-12-29')).can, true);
  assert.deepStrictEqual(L.tryLook(st, 'gomoku.stones.ink', at('2026-12-29')), { ok: true });
  L.setOn(st, false);
  assert.strictEqual(L.tryLook(st, 'xiangqi.board.dryplain', at('2026-12-30')).why, 'off');
  assert.strictEqual(L.tryState(st, at('2026-12-30')).can, false);
});

test('free Town stage: big wins, 1 a week, one held, days and stamp still needed', () => {
  const st = mem();
  const win = (g, r, d) => L.note(st, g, Object.assign({ result: 'win' }, r), at(d || MON));
  assert.ok(!win('chess', { extra: { medium: 1 } }).tfree, 'Medium is not big');
  let o = win('chess', { extra: { hard: 1 } });
  assert.strictEqual(o.tfree, 'chess');
  assert.deepStrictEqual(L.read(st).tf, { g: 'chess', d: MON, wk: MON });
  assert.ok(!win('xiangqi', { extra: { hard: 1 } }).tfree, 'one held');
  let n = L.townNext(L.read(st), 'chess');
  assert.deepStrictEqual([n.price, n.full, n.free, n.ok], [0, 30, true, true]);
  assert.strictEqual(L.townNext(L.read(st), 'xiangqi').price, 30);
  let r = L.build(st, 'chess', at(MON));
  assert.ok(r.ok); assert.strictEqual(r.coins, L.read(st).coins);
  assert.strictEqual(L.read(st).tf.g, '');
  assert.strictEqual(L.townNext(L.read(st), 'chess').price, 40);
  assert.ok(!win('gomoku', { extra: { hard: 1 } }, '2026-12-31').tfree, 'same week: no second one');
  // next week (Monday 2027-01-04): a new one; it still needs the play days
  o = win('chess', { extra: { hard: 1 } }, '2027-01-04');
  assert.strictEqual(o.tfree, 'chess');
  n = L.townNext(L.read(st), 'chess');
  assert.deepStrictEqual([n.free, n.why], [true, 'days']);
  assert.strictEqual(L.build(st, 'chess', at('2027-01-04')).why, 'days');
  assert.strictEqual(L.read(st).tf.g, 'chess', 'kept until used');
});

test('free Town stage: each big win kind, and off', () => {
  const kinds = [['mancala', { level: 'hard' }, true], ['mancala', { level: 'easy' }, false], ['sudoku', { level: 'expert' }, true],
    ['sudoku', { level: 'master-assist' }, true], ['sudoku', { level: 'hard' }, false], ['dice', { extra: { level: 3 } }, true], ['dice', { extra: { level: 2 } }, false],
    ['pipparade', { level: 'h2.5' }, true], ['pipparade', { level: 'h2.4' }, false], ['pipparade', { level: 's2.5' }, false], ['gomoku', { extra: { hard: 1 } }, true], ['animalchess', { extra: { hard: 1 } }, true]];
  for (const k of kinds) assert.strictEqual(L.isBig(k[0], k[1]), k[2], JSON.stringify(k));
  const st = mem();
  L.setOn(st, false);
  assert.strictEqual(L.note(st, 'chess', { result: 'win', extra: { hard: 1 } }, at(MON)), null);
  assert.strictEqual(L.read(st).tf.g, '');
  assert.strictEqual(L.monday('2027-01-03'), '2026-12-28');
  assert.strictEqual(L.monday('2027-01-04'), '2027-01-04');
});

test('a flag lot gets no free stage; a loss never does', () => {
  const st = mem();
  set(st, (s) => { s.stamps.chess = MON; s.town.chess = 3; });
  assert.ok(!L.note(st, 'chess', { result: 'win', extra: { hard: 1 } }, at(MON)).tfree);
  assert.strictEqual(L.note(st, 'xiangqi', { result: 'loss', extra: { hard: 1 } }, at(MON)), null);
  assert.strictEqual(L.read(st).tf.g, '');
});

test('save cleaning: early, tried and tf drop junk', () => {
  const st = mem({ 'og.link.v1': { v: 1, early: { bugpath: [1, 1, 'x', -2, 3, 200], pipswap: [9, 10], chess: [1] }, tried: { day: 'x', id: 'nope', done: 7 }, tf: { g: 'nope', d: '2026-12-28', wk: 5 } } });
  const s = L.read(st);
  assert.deepStrictEqual(s.early, { bugpath: [1, 3], pipswap: [9] });
  assert.deepStrictEqual(s.tried, { day: '', id: '', done: 1 });
  assert.deepStrictEqual(s.tf, { g: '', d: '2026-12-28', wk: '' });
  const f = L.read(mem());
  assert.deepStrictEqual([f.early, f.tried, f.tf], [{}, { day: '', id: '', done: 0 }, { g: '', d: '', wk: '' }]);
});

test('new missed-daily games: a ticket and a late win put a late stick', () => {
  for (const g of ['nonogram', 'codewords', 'letters']) {
    const st = rich(10);
    assert.ok(L.buyLate(st, g, '2026-12-26', at(MON)).ok, g);
    assert.strictEqual(L.lateTicket(st, g), '2026-12-26');
    const o = L.note(st, g, { result: 'win', extra: { late: '2026-12-26' } }, at(MON));
    assert.strictEqual(o.late, '2026-12-26', g);
    assert.deepStrictEqual(L.read(st).late.done[g], ['2026-12-26']);
  }
});

test('looks and these extras never change what note pays', () => {
  const a = mem(), b = rich(0);
  set(b, (s) => { s.early = { bugpath: [1] }; s.tried = { day: MON, id: 'chess.board.marble', done: 0 }; s.tf = { g: 'sudoku', d: MON, wk: MON }; });
  const pa = L.note(a, 'gomoku', { result: 'win', extra: { easy: 1 } }, at(MON));
  const pb = L.note(b, 'gomoku', { result: 'win', extra: { easy: 1 } }, at(MON));
  assert.strictEqual(pa.coins, pb.coins);
});

test('early modes in the game rules: Bug Path 2 stars, Pip Parade 4 stages, Pip Swap level 10; off by default', () => {
  const BP = require('../games/bugpath/bugpath.js');
  const all = () => { const best = {}; for (const m of BP.MAP_IDS) best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; return Object.assign(BP.blankSave(), { best }); };
  const sv = all();
  sv.best[9].lives = 12;   // 2 stars on Hose Line
  assert.strictEqual(BP.chState(sv, 9), 'stars');
  const keep = BP.chEarly;
  try {
    BP.chEarly = (m) => m === 9;
    assert.strictEqual(BP.chState(sv, 9), 'open', 'bought: open at 2 stars');
    sv.best[9].lives = 5;    // 1 star: not even early
    assert.strictEqual(BP.chState(sv, 9), 'stars');
  } finally { BP.chEarly = keep; }
  const PQ = require('../games/pipparade/gauntlet.js');
  const keepH = PQ.hardEarly;
  try {
    assert.ok(!PQ.hardWorld(0, { 3: 1 }));
    PQ.hardEarly = (w) => w === 0;
    assert.ok(PQ.hardWorld(0, { 3: 1 }), '4 stages won and bought: Hard open');
    assert.ok(PQ.hardOpen(0, { 3: 1 }, {}) && !PQ.hardOpen(1, { 3: 1 }, {}), 'still one Hard stage after the other');
    assert.ok(!PQ.hardWorld(0, { 2: 1 }), '3 stages: not yet');
    assert.ok(!PQ.hardWorld(1, { 8: 1 }), 'another world');
  } finally { PQ.hardEarly = keepH; }
  const E = require('../games/pipswap/pipswap.js');
  const W0 = E.WORLDS[0], won = (ids) => { const b = {}; ids.forEach((n) => { b[n] = { st: 1, sc: 1 }; }); return { best: b, open: {} }; };
  const keepS = E.bossEarly;
  try {
    const s10 = won(W0.ids.slice(0, 10)), s9 = won(W0.ids.slice(0, 9));
    W0.boss.forEach((b) => assert.strictEqual(E.levelOpen(s10, b), false));
    E.bossEarly = (w) => w === 0;
    W0.boss.forEach((b) => assert.strictEqual(E.levelOpen(s10, b), true, 'bought after level 10: both bosses'));
    W0.boss.forEach((b) => assert.strictEqual(E.levelOpen(s9, b), false, 'level 9: not yet'));
  } finally { E.bossEarly = keepS; }
});

test('game pages wire the late ticket and the toast', () => {
  const root = path.join(__dirname, '..');
  for (const g of ['nonogram', 'codewords', 'letters']) {
    const html = fs.readFileSync(path.join(root, 'games', g, 'index.html'), 'utf8');
    assert.ok(/js\/link-late\.js/.test(html) && /js\/link-toast\.js/.test(html), g);
  }
  for (const g of ['calcudoku', 'futoshiki', 'skyscrapers', 'mancala']) {
    const html = fs.readFileSync(path.join(root, 'games', g, 'index.html'), 'utf8');
    assert.ok(/js\/link-ui\.js/.test(html) && /js\/link-toast\.js/.test(html) && /css\/rewards\.css/.test(html), g);
  }
});
