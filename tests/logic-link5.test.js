// Linked games Phase 5.0 (v1.229.0, js/link-collect.js, js/collect-data.js, js/look-row.js): the Collection's item
// states from each game's own record and link facts, Ready / Claim, Pennies, the Linked games switch, back pay of old
// progress, Pip Rails map locks, the festival week calendar, its +1 first-win bonus and week sticker (5 a day), sets and
// titles, the save cleaning, and looks never changing a game's rules. Design: offline-apps-design/linked-games/phase5/NOTES.md.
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
const stats = (games) => ({ 'og.stats.v1': { v: 1, games } });
const state = (st, id, d) => L.itemsOf(st, null, at(d || MON)).filter((x) => x.id === id)[0];
const opened = (st) => L.itemsOf(st).filter((x) => x.open).map((x) => x.id);

test('data: item ids, games, rows and sets are sound', () => {
  const ids = new Set();
  for (const it of C.ITEMS) {
    assert.match(it.id, /^[a-z]+\.(pieces|board|stones|map|flag|trophy|banner|tower|back|tiles|hazard|paper|frame|mode|fest|garland|field|buttons|box)\.[a-z]+$/, it.id);   // v1.232.0 + Phase 6 kinds, v1.233.0 Phase 7 gated modes, v1.239.0 festival stickers
    assert.ok(!ids.has(it.id), it.id); ids.add(it.id);
    assert.strictEqual(it.id.split('.')[0], it.game, it.id);
    assert.ok(it.game === 'piprails' || it.game === 'cards' || it.game === 'passport' || it.game === 'season' || L.BY_ID[it.game], it.id);   // v1.232.0 cards: all card games; passport: frames; v1.239.0 season: festival stickers
    if (!it.starter) { assert.ok(it.routes && it.routes.length && it.task, it.id); }
    if (it.needs) assert.ok(ids.has(it.needs) || C.ITEMS.some((x) => x.id === it.needs), it.id);
    // Places always have a route in their own game (fairness rule 3); a look may be link-only.
    if (/^(map|mode)$/.test(it.id.split('.')[1]) && !it.starter) assert.ok(it.routes.some((r) => r.own), it.id + ' own route');
  }
  for (const g of Object.keys(C.ROWS)) for (const r of C.ROWS[g]) assert.ok(C.ITEMS.some((it) => it.id === r.def && it.starter), r.def);
  for (const st of C.SETS) (st.items || []).forEach((id) => assert.ok(ids.has(id), id));
  assert.deepStrictEqual(C.FW_ORDER.slice().sort(), L.DATA.PAGES.map((p) => p.id).sort());
});

test('a fresh save sees only the starters: Malaysia Day and each default look', () => {
  const st = mem();
  assert.deepStrictEqual(opened(st).sort(), C.ITEMS.filter((it) => it.starter).map((it) => it.id).sort());
  assert.ok(opened(st).indexOf('piprails.map.my') >= 0);
  assert.ok(!L.lookOpen(st, 'piprails.map.myb'));
  assert.ok(!L.lookOpen(st, 'xiangqi.pieces.modern'));
  assert.strictEqual(L.readyCount(st), 0);
  assert.strictEqual(L.lookOpen(st, 'nope.board.x'), false);
});

test('old progress counts: Stats sums open looks, quests and Solo games open maps (back pay is the save itself)', () => {
  const st = mem(Object.assign(stats({ xiangqi: { won: 3, sums: { easy: 1, medium: 2 } }, chess: { sums: { hard: 3 } }, mancala: { sums: { cpuWin: 4 } } }), {
    'og.piprails.quests.v1': { my: { a: 1, b: 1, c: 1 }, wilds: { a: 1, b: 1 }, shores: { a: 1, b: 1, c: 1, d: 1 }, realms: { a: 1, b: 1 }, vale: { a: 1 } }
  }));
  const ok = (id, v) => assert.strictEqual(L.lookOpen(st, id), v, id);
  ok('xiangqi.pieces.modern', true); ok('xiangqi.board.meadow', true); ok('xiangqi.board.dryplain', false); ok('xiangqi.pieces.lantern', false);
  assert.deepStrictEqual([state(st, 'xiangqi.board.dryplain').have, state(st, 'xiangqi.board.dryplain').need], [2, 3]);
  ok('chess.board.marble', true); ok('mancala.board.stone', false);
  // 12 quests: Malaysia Night (3 on my), Wilds (quests on my), Shores (3+), Realms (6+), Vale (10+); Nights with 2 on the world
  ['piprails.map.myb', 'piprails.map.wilds', 'piprails.map.shores', 'piprails.map.realms', 'piprails.map.vale', 'piprails.map.wildsb', 'piprails.map.shoresb', 'piprails.map.realmsb'].forEach((id) => ok(id, true));
  ok('piprails.map.valeb', false);
  assert.strictEqual(state(st, 'piprails.map.valeb').have, 1);
  // open by own route reads Ready until claimed
  assert.ok(state(st, 'xiangqi.board.meadow').ready);
});

test('Pip Rails: a Solo game on Malaysia opens Pebble Wilds; a world with a quest of its own stays open', () => {
  let st = mem({ 'og.piprails.solo.v1': { v: 1, maps: { my: { n: 1, best: 90 } } } });
  assert.ok(L.lookOpen(st, 'piprails.map.wilds'));
  assert.ok(!L.lookOpen(st, 'piprails.map.shores'));
  st = mem({ 'og.piprails.quests.v1': { vale: { a: 1 } } });   // an old save that played Vale
  assert.ok(L.lookOpen(st, 'piprails.map.vale'));
  assert.ok(!L.lookOpen(st, 'piprails.map.valeb'), 'its Night still needs 2');
});

test('claim: once, only when Ready; own-route claims work with Linked games off', () => {
  const st = mem(stats({ gomoku: { sums: { hard: 1 } } }));
  assert.deepStrictEqual(L.claimItem(st, 'gomoku.board.bamboo', at(MON)), { ok: false, why: 'task' });
  L.setOn(st, false);
  assert.ok(L.claimItem(st, 'gomoku.stones.ink', at(MON)).ok);
  assert.strictEqual(L.claimItem(st, 'gomoku.stones.ink', at(MON)).why, 'own');
  assert.strictEqual(L.read(st).own['gomoku.stones.ink'], MON);
  assert.ok(!state(st, 'gomoku.stones.ink').ready);
  assert.strictEqual(L.claimItem(st, 'gomoku.stones.classic', at(MON)).why, 'own', 'a starter is owned');
});

test('link routes pause with off; they need the Claim to open', () => {
  const st = mem();
  set(st, (s) => { s.rails.realms = ['a', 'b', 'c', 'd']; s.cf['dice.l1'] = MON; });
  assert.ok(state(st, 'xiangqi.pieces.papercut').ready);
  assert.ok(!L.lookOpen(st, 'xiangqi.pieces.papercut'), 'a link route needs the Claim');
  assert.ok(state(st, 'piprails.map.shores').ready);
  L.setOn(st, false);
  assert.ok(!state(st, 'xiangqi.pieces.papercut').ready, 'off: link tasks pause');
  assert.strictEqual(L.claimItem(st, 'xiangqi.pieces.papercut', at(MON)).why, 'task');
  L.setOn(st, true);
  assert.ok(L.claimItem(st, 'xiangqi.pieces.papercut', at(MON)).ok);
  assert.ok(L.lookOpen(st, 'xiangqi.pieces.papercut'));
  L.setOn(st, false);
  assert.ok(L.lookOpen(st, 'xiangqi.pieces.papercut'), 'owned stays open when off');
});

test('buy: price, coins, needs, not for sale, off, clock', () => {
  const st = mem();
  set(st, (s) => { s.coins = 30; s.day = s.hi = MON; });
  assert.strictEqual(L.buyItem(st, 'xiangqi.pieces.papercut', at(MON)).why, 'sale');
  assert.strictEqual(L.buyItem(st, 'xiangqi.board.meadow', at(MON)).why, 'needs', 'Meadow needs Modern open');
  assert.strictEqual(L.buyItem(st, 'piprails.map.wildsb', at(MON)).why, 'needs', 'a Night needs its Day');
  assert.strictEqual(L.buyItem(st, 'piprails.map.shores', at(MON)).why, 'sale', 'no Pennies route listed');
  assert.ok(L.buyItem(st, 'xiangqi.pieces.modern', at(MON)).ok);
  assert.strictEqual(L.read(st).coins, 20);
  assert.ok(L.buyItem(st, 'xiangqi.board.meadow', at(MON)).ok);
  assert.strictEqual(L.read(st).coins, 5);
  assert.strictEqual(L.buyItem(st, 'xiangqi.board.meadow', at(MON)).why, 'open');
  assert.strictEqual(L.buyItem(st, 'chess.board.marble', at(MON)).why, 'coins');
  assert.strictEqual(L.buyItem(st, 'chess.board.marble', at('2026-12-27')).why, 'clock');
  L.setOn(st, false);
  assert.strictEqual(L.buyItem(st, 'mancala.board.stone', at(MON)).why, 'off');
});

test('back pay: link facts from Stats once, while on; then from wins', () => {
  const st = mem(stats({ dice: { max: { level: 2 } }, chess: { sums: { medium: 1 } }, sudoku: { best: { 'master-assist': { timeMs: 1 } } } }));
  L.setOn(st, false);
  assert.deepStrictEqual(L.backPay(st, at(MON)), [], 'off: wait');
  L.setOn(st, true);
  assert.deepStrictEqual(L.backPay(st, at(MON)).sort(), ['dice.l1', 'sudoku.expert', 'two.medium']);
  assert.deepStrictEqual(L.backPay(st, at(MON)), [], 'once');
  assert.strictEqual(L.read(st).bp, 1);
  const st2 = mem();
  L.backPay(st2, at(MON));
  assert.deepStrictEqual(L.read(st2).cf, {});
  L.note(st2, 'dice', { result: 'win', extra: { level: 1 } }, at(MON));
  L.note(st2, 'xiangqi', { result: 'win', extra: { easy: true } }, at(MON));
  L.note(st2, 'sudoku', { result: 'win', level: 'expert' }, at(MON));
  assert.deepStrictEqual(Object.keys(L.read(st2).cf).sort(), ['dice.l1', 'sudoku.expert']);
  L.note(st2, 'chess', { result: 'win', extra: { hard: true } }, at(MON));
  assert.ok(L.read(st2).cf['two.medium']);
  assert.ok(state(st2, 'piprails.map.vale').ready);
});

test('festival calendar: Monday weeks from 2026-12-21 in the fixed group order', () => {
  assert.deepStrictEqual(L.festOf('2026-12-21'), { group: 'grids', name: 'Grids Week', start: '2026-12-21', left: 7, i: 0 });
  assert.strictEqual(L.festOf('2026-12-27').group, 'grids');
  assert.strictEqual(L.festOf('2026-12-27').left, 1);
  assert.strictEqual(L.festOf(MON).group, 'pics');
  assert.strictEqual(L.festOf('2027-02-01').group, 'two');
  assert.strictEqual(L.festOf('2027-02-15').group, 'grids', '8 weeks, then again');
  assert.strictEqual(L.festOf('2026-12-20').group, 'adventure', 'before the start counts back');
});

test('festival week: +1 on the first win of the day only in its group; week sticker at 5 wins, 5 a day', () => {
  const st = mem();
  let r = L.note(st, 'nonogram', { result: 'win' }, at(MON));   // Pictures Week: stamp 5 + first 1 + week 1
  assert.strictEqual(r.coins, 7);
  r = L.note(st, 'nonogram', { result: 'win' }, at(MON));
  assert.strictEqual(r, null, 'second win of the day pays nothing');
  r = L.note(st, 'sudoku', { result: 'win' }, at(MON));
  assert.strictEqual(r.coins, 6, 'Grids is not this week: stamp 5 + first 1');
  r = L.note(st, 'dotlanes', { result: 'end' }, at(MON));
  assert.strictEqual(r.coins, 6, 'a finished game is not a win: no bonus');
  assert.strictEqual(L.festNow(st, at(MON)).have, 2);
  L.note(st, 'spotdiff', { result: 'win' }, at(MON));
  L.note(st, 'spotdiff', { result: 'win' }, at(MON));
  assert.strictEqual(L.festNow(st, at(MON)).have, 4, 'every win in the group counts');
  assert.strictEqual(L.read(st).fw.dn, 4);
  r = L.note(st, 'nonogram', { result: 'win' }, at('2026-12-29'));
  assert.ok(r.fest.got);
  assert.strictEqual(L.read(st).fs.pics, '2026-12-29');
  assert.ok(L.stickers(st, at('2026-12-29')).filter((x) => x.group === 'pics')[0].own);
  assert.strictEqual(L.note(st, 'nonogram', { result: 'win' }, at('2026-12-30')).fest, undefined, 'won: no more counting');
  // the next week starts again at 0 for its own group
  assert.strictEqual(L.festNow(st, at('2027-01-04')).group, 'maths');
  assert.strictEqual(L.festNow(st, at('2027-01-04')).have, 0);
  // off: no bonus, no count
  const st2 = mem(); L.setOn(st2, false);
  assert.strictEqual(L.note(st2, 'nonogram', { result: 'win' }, at(MON)), null);
  assert.strictEqual(L.read(st2).fw.n, 0);
});

test('clock set back: nothing counts toward the week', () => {
  const st = mem();
  L.note(st, 'nonogram', { result: 'win' }, at('2026-12-30'));
  L.note(st, 'nonogram', { result: 'win' }, at('2026-12-29'));
  assert.strictEqual(L.read(st).fw.n, 1);
});

test('sets and titles: Board Keeper when its 5 boards are open; only a done set can be worn', () => {
  const st = mem(stats({ xiangqi: { sums: { medium: 3 } }, chess: { sums: { medium: 3 } }, gomoku: { sums: { medium: 3 } }, mancala: { sums: { cpuWin: 5 } } }));
  let bk = L.setsOf(st).filter((x) => x.id === 'boardkeeper')[0];
  assert.deepStrictEqual([bk.have, bk.need, bk.done], [5, 5, true]);
  assert.ok(L.setTitle(st, 'boardkeeper'));
  assert.strictEqual(L.read(st).title, 'boardkeeper');
  assert.ok(!L.setTitle(st, 'festfriend'));
  assert.ok(L.setTitle(st, ''));
  const st2 = mem();
  assert.ok(!L.setTitle(st2, 'boardkeeper'));
});

test('pin and the save: unknown ids drop, bad fields read as empty', () => {
  const st = mem();
  assert.ok(L.setPin(st, 'xiangqi.board.dryplain'));
  assert.ok(!L.setPin(st, 'xiangqi.board.gold'));
  assert.strictEqual(L.read(st).pin, 'xiangqi.board.dryplain');
  set(st, (s) => { s.own['xiangqi.board.gold'] = MON; s.own['xiangqi.board.dryplain'] = 'x'; s.own['xiangqi.board.paper'] = MON; s.cf.zzz = MON; s.title = 'nope'; s.fw = { wk: 'bad', n: 99 }; s.fs = { pics: MON, zzz: MON }; s.bp = 7; });
  const s = L.read(st);
  assert.deepStrictEqual(s.own, {});
  assert.deepStrictEqual(s.cf, {});
  assert.strictEqual(s.title, '');
  assert.deepStrictEqual(s.fw, { wk: '', n: 5, d: '', dn: 0 });
  assert.deepStrictEqual(s.fs, { pics: MON });
  assert.strictEqual(s.bp, 0);
  // Phase 4 wardrobe items stay in own
  set(st, (x) => { x.own['avatar.hat.beanie'] = MON; });
  assert.strictEqual(L.read(st).own['avatar.hat.beanie'], MON);
});

test('looks never change pays: a Stats.record pays the same with any looks owned', () => {
  const a = mem(), b = mem();
  set(b, (s) => { C.ITEMS.forEach((it) => { if (!it.starter) s.own[it.id] = MON; }); s.title = ''; s.pin = 'chess.board.marble'; });
  for (const [g, r] of [['chess', { result: 'win', extra: { medium: true } }], ['sudoku', { result: 'win', daily: true }], ['xiangqi', { result: 'end' }]]) {
    assert.deepStrictEqual(L.note(a, g, r, at(MON)), L.note(b, g, r, at(MON)), g);
  }
});

test('in-game look rows: a locked look is never kept; an open one stays; rule files read no looks', () => {
  const st = mem(stats({ xiangqi: { sums: { easy: 1 } } }));
  globalThis.OGLink = L; globalThis.OGCollectData = C; globalThis.localStorage = st;
  delete require.cache[require.resolve('../js/look-row.js')];
  require('../js/look-row.js');
  const R = globalThis.OGLookRow;
  const set1 = { pieces: 'modern', board: 'meadow' };
  const lost = R.fix('xiangqi', set1);
  assert.deepStrictEqual(set1, { pieces: 'modern', board: 'paper' });
  assert.deepStrictEqual(lost.map((x) => x.was), ['meadow']);
  assert.match(R.lostLine(lost), /^Meadow camp board: win 1 game vs Medium or Hard to keep it\.$/);
  const set2 = { board: 'gold' }; R.fix('chess', set2); assert.deepStrictEqual(set2, { board: 'classic' });
  const set3 = { board: 'stone' }; R.fix('mancala', set3); assert.deepStrictEqual(set3, { board: 'paper' });
  delete globalThis.OGLink; delete globalThis.OGCollectData; delete globalThis.localStorage; delete globalThis.OGLookRow;
  // The rules files of the 5 games never read a look or the Collection: looks can not change a move or the computer's reply.
  for (const f of ['games/xiangqi/xiangqi.js', 'games/chess/chess.js', 'games/gomoku/gomoku.js', 'games/gomoku/gomoku-ai.js', 'games/animalchess/animalchess.js', 'games/mancala/mancala.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert.ok(!/OGLink|OGLookRow|OGCollect|dryplain|lantern|papercut|marble|bamboo/i.test(src), f);
  }
});

test('Pip Rails locks: Solo and Host + Play only (ui/locks.js), and setup never starts a locked map', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'games/piprails/ui/locks.js'), 'utf8');
  assert.match(src, /U\.LOCKED_ROLES = \{ solo: 1, hostplay: 1 \};/);
  const setup = fs.readFileSync(path.join(__dirname, '..', 'games/piprails/ui/setup.js'), 'utf8');
  assert.match(setup, /if \(U\.lockOf && U\.lockOf\(r, pick\.map, pick\.side\)\)/);
  assert.match(setup, /function chooseMap\(id\) \{ if \(locked\(id\)\)/);
});
