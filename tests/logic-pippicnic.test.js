// Pip Picnic logic tests (v3): the grid tray (only open tiles: the top row, or next to an empty cell linked to the
// top), the tray parts (rock, mystery, ice, lock + key, linked pair, extra slot), the buried-tile trap, the v2 rules
// that stay (waiting tiles start the moment a way opens, slots jam, exact counts, the fast settle), the fixed
// palette (no two colours of a level closer than CIEDE2000 20), Worlds / stars / old saves, and every level:
// its win line wins, Hint from the start wins, the casual-bot win % sits in its band.
// Run: node --test tests/logic-pippicnic.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const P = require('../games/pippicnic/logic/picnic.js');
const G = require('../games/pippicnic/logic/grid.js');
const R = require('../games/pippicnic/logic/progress.js');
const LEVELS = require('../games/pippicnic/data/levels.js');
const C = require('../tools/pippicnic-colors.js');
const PLAN = require('../tools/pippicnic-plan.js');

const RING = ['rrrr', 'rwwr', 'rrrr'];
// a tray: rows of cells, joined
const tray = (w, ...rows) => ({ w, cells: rows.join(' ') });

test('pippicnic: the owner\'s example: White waits behind Red, then eats once Red opens a way', () => {
  const L = { rows: RING, slots: 2, tray: tray(2, 'w2 r10') };
  assert.deepEqual(P.check(L), []);
  let s = P.start(L);
  let r = P.pick(s, 0);
  assert.ok(r.ok); assert.equal(r.log.length, 0, 'White can reach nothing');
  s = r.state;
  assert.equal(s.slots.length, 1); assert.equal(s.slots[0].n, 2, 'White waits in its slot with all its ants');
  assert.deepEqual(P.waiting(s).map((t) => t.c), ['w']);
  r = P.pick(s, 1);
  s = r.state;
  assert.ok(P.won(s), 'Red cleared the ring and White kept sending ants');
  const firstW = r.log.findIndex((e) => e.c === 'w');
  assert.ok(firstW > 0 && r.log.slice(firstW).some((e) => e.c === 'r'), 'White starts while Red is still eating');
  assert.equal(s.slots.length, 0, 'spent tiles leave their slots');
});

test('pippicnic: one slot: White first jams (lost), Red first wins; solve and hint find it', () => {
  const L = { rows: RING, slots: 1, tray: tray(2, 'w2 r10') };
  const a = P.pick(P.start(L), 0).state;
  assert.ok(P.lost(a)); assert.deepEqual(P.canPick(a), []);
  assert.equal(P.pick(a, 1).why, 'full', 'no free slot');
  let b = P.pick(P.start(L), 1).state;
  assert.ok(!P.lost(b) && !P.won(b));
  b = P.pick(b, 0).state;
  assert.ok(P.won(b));
  assert.deepEqual(P.solve(L).line, [1, 0]);
  assert.equal(P.hint(P.start(L)), 1);
});

test('pippicnic: a tile eats exactly its number, nearest the hill first, then leaves', () => {
  const L = { rows: RING, slots: 1, tray: tray(1, 'r4', 'r6', 'w2') };
  let r = P.pick(P.start(L), 0);
  assert.equal(r.log.length, 4); assert.equal(r.state.left, 8); assert.equal(r.state.slots.length, 0);
  assert.ok(r.log[0].i >= 8, 'bottom row first: the hill sits under the bottom middle');
  r = P.pick(r.state, 1); r = P.pick(r.state, 2);
  assert.ok(P.won(r.state));
  assert.equal(P.pick(r.state, 0).why, 'empty');
});

test('pippicnic: a tile with more ants than open blocks eats some and waits holding its slot', () => {
  const L = { rows: ['wrrr', 'rwrr', 'rrrr'], slots: 2, tray: tray(2, 'w2 r10') };
  let s = P.pick(P.start(L), 0).state;
  assert.equal(s.left, 11); assert.equal(s.slots[0].n, 1, 'ate 1, waits for 1');
  s = P.pick(s, 1).state;
  assert.ok(P.won(s));
});

test('pippicnic: grid tray: only open tiles: the top row, or next to an empty cell linked to the top', () => {
  // 3 wide: row 0 a b c, row 1 d - e (a cut cell), row 2 f g h
  const L = { rows: ['rrrrrrrr', 'rrrrrrrr'], slots: 6, tray: tray(3, 'r1 r2 r1', 'r2 - r2', 'r2 r3 r3') };
  assert.deepEqual(P.check(L), []);
  let s = P.start(L);
  assert.deepEqual(P.canPick(s), [0, 1, 2], 'top row only');
  assert.deepEqual(P.status(s), ['open', 'open', 'open', 'closed', 'none', 'closed', 'closed', 'closed', 'closed']);
  assert.equal(P.pick(s, 3).why, 'closed', 'a closed tile is refused');
  // take the middle top tile: its cell is empty, but the cut cell under it is a wall, so nothing below opens
  const m = P.pick(s, 1).state;
  assert.deepEqual(P.canPick(m), [0, 2]);
  // take the top-left: the tile under it opens, then the bottom-left, then the bottom middle
  s = P.pick(s, 0).state;
  assert.deepEqual(P.canPick(s), [1, 2, 3]);
  s = P.pick(s, 3).state;
  assert.ok(P.canPick(s).includes(6) && !P.canPick(s).includes(7));
  s = P.pick(s, 6).state;
  assert.ok(P.canPick(s).includes(7), 'opens along a chain of empty cells');
  // an empty cell that does not link to the top opens nothing
  const g = [0, 5, 5, 5, 0, 5, 5, 5, 5].map((v) => (v ? 1 : 0)), gr = { w: 3, cell: g.map((v) => v || 0) };
  const reach = G.reach(gr, g);
  assert.equal(reach[4], 0, 'a pocket in the middle is not linked');
  assert.ok(!G.isOpen(gr, g, 7, reach), 'so the tile under it stays closed');
});

test('pippicnic: rock never opens and walls the path; it is not a tile', () => {
  const L = { rows: ['rrrrrr'], slots: 3, tray: tray(2, 'r2 #', 'r2 r2') };
  assert.deepEqual(P.check(L), []);
  let s = P.start(L);
  assert.deepEqual(P.status(s).slice(0, 2), ['open', 'rock']);
  assert.deepEqual(P.canPick(s), [0], 'the tile under the rock is closed');
  s = P.pick(s, 0).state;
  assert.deepEqual(P.canPick(s), [2]);
  s = P.pick(s, 2).state;
  assert.deepEqual(P.canPick(s), [3], 'it opens from the side, not through the rock');
  assert.equal(P.tilesLeft(s), 1);
});

test('pippicnic: mystery tiles are normal tiles to the rules; the mark is kept for the page', () => {
  const L = { rows: ['rrrr'], slots: 2, tray: tray(1, 'r2', 'r2?') };
  const s = P.start(L);
  assert.ok(s.grid.tiles[s.g[1]].mys, 'parsed as a mystery');
  assert.equal(P.status(s)[1], 'closed');
  assert.equal(P.status(P.pick(s, 0).state)[1], 'open', 'open now: the page shows its colour');
});

test('pippicnic: ice is frozen until 2 tiles next to it are taken', () => {
  // ice in the top middle, open from the start but frozen
  const L = { rows: ['rrrrrrrr'], slots: 6, tray: tray(3, 'r1 r2* r1', 'r1 r2 r1') };
  let s = P.start(L);
  assert.equal(P.status(s)[1], 'frozen');
  assert.equal(P.pick(s, 1).why, 'frozen');
  s = P.pick(s, 0).state;
  assert.equal(P.status(s)[1], 'frozen', 'one taken: cracked, still frozen');
  assert.equal(G.taken(s.grid, s.g, 1), 1);
  s = P.pick(s, 2).state;
  assert.equal(P.status(s)[1], 'open', 'two taken: thawed');
  assert.ok(P.pick(s, 1).ok);
});

test('pippicnic: a lock opens once its key tile has left the tray', () => {
  const L = { rows: ['rrrrr'], slots: 6, tray: tray(3, 'r1L1 r1 r1', 'r1 - r1K1') };
  assert.deepEqual(P.check(L), []);
  assert.ok(P.check({ rows: ['rr'], slots: 2, tray: tray(2, 'r1L2 r1') }).some((x) => /lock 2 has no key/.test(x)));
  let s = P.start(L);
  assert.equal(P.status(s)[0], 'locked');
  assert.equal(P.pick(s, 0).why, 'locked');
  s = P.pick(s, 2).state;
  assert.equal(P.status(s)[0], 'locked', 'the key is still in the tray');
  s = P.pick(s, 5).state;
  assert.equal(P.status(s)[0], 'open', 'key gone: the lock opens');
});

test('pippicnic: a linked pair goes together, needs 2 free slots, either end can be tapped', () => {
  const L = { rows: ['rrrrwwww'], slots: 2, tray: tray(2, 'r4= w4') };
  assert.deepEqual(P.check(L), []);
  let s = P.start(L);
  const r = P.pick(s, 1);
  assert.ok(r.ok); assert.equal(r.tiles.length, 2);
  assert.deepEqual(r.tiles.map((t) => t.c), ['w', 'r'], 'the tapped tile takes its slot first');
  assert.ok(P.won(r.state));
  // only one free slot: refused
  const L2 = { rows: ['rrrrwwwwkk'], slots: 2, tray: tray(3, 'k2 r4= w4') };
  s = P.pick(P.start({ rows: ['wwwwkkrrrr'], slots: 2, tray: tray(3, 'k2 r4= w4') }), 0).state;
  s.slots = [{ c: 'k', n: 1, id: 99 }];   // one slot held
  assert.equal(P.pick(s, 1).why, 'pair');
  assert.ok(P.check(L2).length === 0);
  // a link with no tile to its right is bad data
  assert.ok(P.check({ rows: ['rr'], slots: 2, tray: tray(2, 'r1 r1=') }).some((x) => /linked/.test(x)));
});

test('pippicnic: an extra slot: needs no slot, adds one for the rest of the level, at most 6 and 2 a level', () => {
  const L = { rows: RING, slots: 1, tray: tray(2, 'w2 r4', '+ r6') };
  assert.deepEqual(P.check(L), []);
  let s = P.pick(P.start(L), 0).state;          // White waits in the only slot
  assert.ok(!P.lost(s), 'not lost: the blanket is open... once reachable');
  assert.deepEqual(P.canPick(s), [2], 'with the slot full, only the blanket can be tapped');
  s = P.pick(s, 2).state;
  assert.equal(s.cap, 2); assert.equal(P.extrasLeft(s), 0);
  s = P.pick(s, 1).state; s = P.pick(s, 3).state;
  assert.ok(P.won(s));
  // early or late matters: tap the blanket last and the White jam is a loss
  const late = { rows: RING, slots: 1, tray: tray(2, 'w2 r4', 'r6 +') };
  assert.ok(P.lost(P.pick(P.start(late), 0).state), 'blanket buried under White: White first jams');
  assert.ok(P.solve(late).wins === 1);
  assert.ok(P.check({ rows: RING, slots: 5, tray: tray(2, 'w2 r10', '+ +') }).some((x) => /extra/.test(x)), 'never above 6');
  assert.ok(P.check({ rows: RING, slots: 1, tray: tray(2, 'w2 r10', '+ +', '+ -') }).some((x) => /extra/.test(x)), 'at most 2');
});

test('pippicnic: the buried-tile trap: a wrong early pick buries the colour you need', () => {
  // Red 6 sits under White. Red 4 first opens the ring, then White, then Red 6. White first holds the only slot.
  const L = { rows: RING, slots: 1, tray: tray(2, 'w2 r4', 'r6 -') };
  assert.deepEqual(P.check(L), []);
  assert.deepEqual(P.solve(L).line, [1, 0, 2]);
  assert.ok(P.lost(P.pick(P.start(L), 0).state), 'White first: stuck with Red 6 buried');
});

test('pippicnic: check catches wrong counts and palettes; replay skips refused taps; pick never changes its state', () => {
  assert.ok(P.check({ rows: RING, slots: 2, tray: tray(2, 'w2 r9') }).some((x) => /r: 10 blocks, tiles hold 9/.test(x)));
  assert.ok(P.check({ rows: RING, slots: 2, tray: tray(2, 'w2 r10'), pal: { r: ['#f00', 'Red'] } }).some((x) => /w: not in the palette/.test(x)));
  assert.ok(P.check({ rows: RING, slots: 0, tray: tray(2, 'w2 r10') }).length);
  assert.ok(P.check({ rows: RING, slots: 2, tray: tray(3, 'w2 r10') }).length, 'cells not in rows of w');
  const s = P.replay({ rows: RING, slots: 1, tray: tray(2, 'w2 r10') }, [0, 1, 1]);
  assert.deepEqual(s.moves, [0], 'the taps after the jam are refused');
  const t = P.start(LEVELS[3]), before = JSON.stringify(t);
  P.pick(t, 0); P.pick(t, 1); P.hint(t, 200);
  assert.equal(JSON.stringify(t), before);
});

test('pippicnic: big boards: the fast settle eats the same blocks as the plain rule (nearest open block, fresh walk)', () => {
  function plain(s) {
    const log = [];
    for (;;) {
      let ate = false;
      for (const t of s.slots) { if (t.n <= 0) continue; const i = P.nearest(s, t.c); if (i < 0) continue; s.cells[i] = ''; s.left--; t.n--; ate = true; log.push({ c: t.c, i, id: t.id }); }
      s.slots = s.slots.filter((x) => x.n > 0);
      if (!ate) return log;
    }
  }
  const r = P.rng(5);
  for (let g = 0; g < 200; g++) {
    const w = 5 + Math.floor(r() * 30), h = 5 + Math.floor(r() * 30), cells = [];
    for (let i = 0; i < w * h; i++) cells.push(r() < 0.15 ? '' : 'abcd'[Math.floor(r() * 4)]);
    const s = { w, h, cells, left: cells.filter(Boolean).length, slots: [...'abcd'].map((c, k) => ({ c, n: 1 + Math.floor(r() * w * h / 4), id: k })) };
    const a = JSON.parse(JSON.stringify(s)), b = JSON.parse(JSON.stringify(s));
    assert.deepEqual(P.settle(b), plain(a), 'board ' + g);
  }
});

test('pippicnic: colours: one fixed palette, no two colours of a level under CIEDE2000 20, at most 9 a level', () => {
  assert.ok(Math.abs(C.de('#000000', '#ffffff') - 100) < 0.01);
  assert.ok(Math.abs(C.de('#ff0000', '#ff0000')) < 1e-9);
  // the old brown pair players mixed up
  assert.ok(C.de('#8a5a33', '#b9844a') < 20, 'brown and light brown were too close');
  assert.deepEqual(C.close(C.PAL), [], 'every palette pair is 20 or more apart');
  for (const L of LEVELS) {
    const ks = Object.keys(L.pal);
    assert.ok(ks.length <= C.MAX, L.name + ' has ' + ks.length + ' colours');
    ks.forEach((k) => assert.deepEqual(L.pal[k], C.PAL[k], L.name + ' ' + k + ' is the fixed palette colour'));
    assert.deepEqual(C.close(L.pal), [], L.name + ': colours too close');
  }
});

test('pippicnic: 24 levels in 4 Worlds of 6: exact counts, the win line wins, Hint wins, casual bot in band', () => {
  assert.equal(LEVELS.length, 24);
  LEVELS.forEach((L, k) => {
    const cfg = PLAN[k];
    assert.equal(L.id, k + 1); assert.equal(L.world, Math.floor(k / 6) + 1);
    assert.deepEqual(P.check(L), [], L.name);
    assert.ok(L.tip && L.name && L.slots >= 2, L.name);
    const gr = G.parse(L.tray);
    // the tray size rule: 5x5 unless walled (rocks + holes >= 30%), then 6 wide and 8-10 rows
    const walls = gr.cell.filter((v) => v < 0).length;
    assert.ok(PLAN.sizeOk(gr.w, gr.h, walls), L.name + ' grid ' + gr.w + 'x' + gr.h + ' walls ' + walls);
    assert.deepEqual([gr.w, gr.h], cfg.grid, L.name + ' grid as planned');
    // the parts the plan asks for are there
    const t = gr.tiles.slice(1), has = { rock: gr.cell.filter((v) => v === -2).length, mys: t.filter((x) => x.mys).length,
      ice: t.filter((x) => x.ice).length, lock: t.filter((x) => x.lock).length, pair: t.filter((x) => x.link).length, extra: t.filter((x) => x.x).length };
    for (const p of Object.keys(has)) assert.equal(has[p], (cfg.parts || {})[p] || 0, L.name + ' ' + p);
    let s = P.start(L);
    for (const i of L.line) { const r = P.pick(s, i); assert.ok(r.ok, L.name + ' line tap ' + i + ' ' + r.why); s = r.state; }
    assert.ok(P.won(s), L.name + ' line wins');
    s = P.start(L);
    let guard = 0;
    while (!P.won(s) && guard++ < 150) { const h = P.hint(s, 200, L.line); assert.notEqual(h, null, L.name); s = P.pick(s, h).state; }
    assert.ok(P.won(s), L.name + ' hint line wins');
    const c = P.winRate(L, 'casual', 200, 11);
    assert.ok(c >= cfg.band[0] && c <= cfg.band[1], `${L.name} casual ${c} not in ${cfg.band}`);
  });
  // every World ends on its hardest level
  for (let w = 1; w <= 4; w++) {
    const b = PLAN.filter((c) => c.world === w).map((c) => c.band[0]);
    assert.equal(Math.min(...b), b[5], 'World ' + w + ' ends hardest');
  }
});

test('pippicnic: Worlds: World 1 open, the next opens after 4 clears, a World with a clear stays open; stars', () => {
  const sv = R.fresh();
  assert.ok(R.worldOpen(sv, LEVELS, 1) && !R.worldOpen(sv, LEVELS, 2));
  assert.ok(R.levelOpen(sv, LEVELS, 1) && !R.levelOpen(sv, LEVELS, 2), 'one level at a time');
  [1, 2, 3].forEach((i) => { sv.done[i] = true; });
  assert.ok(!R.worldOpen(sv, LEVELS, 2) && R.levelOpen(sv, LEVELS, 4));
  sv.done[4] = true;
  assert.ok(R.worldOpen(sv, LEVELS, 2) && R.levelOpen(sv, LEVELS, 7) && !R.levelOpen(sv, LEVELS, 8));
  assert.ok(!R.worldOpen(sv, LEVELS, 3));
  sv.done[15] = true;
  assert.ok(R.worldOpen(sv, LEVELS, 3) && R.levelOpen(sv, LEVELS, 15) && R.levelOpen(sv, LEVELS, 16), 'never locked out of a cleared level');
  assert.deepEqual([0, 1, 2, 3, 9].map(R.stars), [3, 2, 2, 1, 1]);
});

test('pippicnic: old saves: v2 and v1 clears move to their new places with 3 stars; the level in play restarts', () => {
  const store = (o) => { const m = Object.assign({}, o); return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, m }; };
  let st = store({ 'og.pippicnic.v2': JSON.stringify({ at: 8, done: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true }, cur: 7, moves: [0, 1, 2] }) });
  let s = R.load(st, LEVELS);
  assert.deepEqual(Object.keys(s.done).map(Number).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 13]);
  assert.equal(s.stars[13], 3); assert.equal(s.cur, 13, 'Donut (old 7) is level 13'); assert.deepEqual(s.moves, [], 'old column taps dropped');
  assert.ok(JSON.parse(st.m['og.pippicnic.v3']).done[6], 'written as v3');
  [1, 2, 3, 4, 5, 6, 7, 13].forEach((i) => assert.ok(R.levelOpen(s, LEVELS, i), 'cleared level ' + i + ' stays open'));
  assert.ok(R.levelOpen(s, LEVELS, 8) && R.levelOpen(s, LEVELS, 14));
  st = store({ 'og.pippicnic.v1': JSON.stringify({ at: 5, done: { 1: true, 4: true, 5: true }, cur: 5 }) });
  s = R.load(st, LEVELS);
  assert.deepEqual(Object.keys(s.done).map(Number).sort((a, b) => a - b), [1, 5, 7], 'v1 4 -> Big toadstool 5, v1 5 -> Cupcake 7');
  s = R.load(store({ 'og.pippicnic.v3': 'not json' }), LEVELS);
  assert.deepEqual(s.done, {}); assert.equal(s.cur, 1);
  s = R.load(store({ 'og.pippicnic.v3': JSON.stringify({ done: { 1: true }, stars: { 1: 2 }, cur: 9, moves: [1] }) }), LEVELS);
  assert.equal(s.cur, 2, 'a locked saved level falls back to the open one'); assert.deepEqual(s.moves, []);
  // v3 save from before the small trays: clears and stars stay, the taps of the level in play drop (other cells now)
  st = store({ 'og.pippicnic.v3': JSON.stringify({ done: { 1: true, 2: true }, stars: { 1: 3, 2: 2 }, cur: 3, moves: [4, 9], hints: 1 }) });
  s = R.load(st, LEVELS);
  assert.deepEqual(s.done, { 1: true, 2: true }); assert.deepEqual(s.stars, { 1: 3, 2: 2 });
  assert.equal(s.cur, 3); assert.deepEqual(s.moves, [], 'old-tray taps dropped'); assert.equal(s.hints, 0); assert.equal(s.tray, R.TRAY);
  s = R.load(store({ 'og.pippicnic.v3': JSON.stringify({ done: { 1: true }, stars: { 1: 3 }, cur: 2, moves: [3], hints: 1, tray: R.TRAY }) }), LEVELS);
  assert.deepEqual(s.moves, [3], 'taps on the current tray stay'); assert.equal(s.hints, 1);
});

test('pippicnic: ant speed 1x/2x is saved with the game and defaults to 1x', () => {
  const store = (o) => { const m = Object.assign({}, o); return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, m }; };
  let s = R.load(store({}), LEVELS);
  assert.equal(s.speed, 1, 'fresh save: 1x');
  s = R.load(store({ 'og.pippicnic.v3': JSON.stringify({ done: {}, stars: {}, cur: 1, moves: [], hints: 0, tray: R.TRAY, speed: 2 }) }), LEVELS);
  assert.equal(s.speed, 2, '2x is kept');
  s = R.load(store({ 'og.pippicnic.v3': JSON.stringify({ done: {}, stars: {}, cur: 1, moves: [], hints: 0, tray: R.TRAY, speed: 3 }) }), LEVELS);
  assert.equal(s.speed, 1, 'an unknown speed falls back to 1x');
});

test('pippicnic: ants walk a steady 12 cells/s with no board-size floor and no 2.2s squeeze', () => {
  global.PicnicArt = require('../games/pippicnic/ui/art.js');
  const F = require('../games/pippicnic/ui/fx.js');
  for (const L of [LEVELS[0], LEVELS[8], LEVELS[23]]) {
    const v = PicnicArt.layout(360, 400, L.rows[0].length, L.rows.length);
    const s = P.start(L), r = P.pick(s, L.line[0]);
    assert.ok(r.ok, L.name + ' first tap');
    const ants = new F.Ants(v, s.cells, r.log, L.pal);
    assert.equal(ants.sp, 12 * v.cell, L.name + ': speed is 12 cells/s');
    assert.equal(ants.rate, 1, L.name + ': no whole-run compression');
    assert.ok(ants.list.length > 0);
    for (const a of ants.list) {
      const trip = a.back - a.start;
      assert.ok(Math.abs(trip - (2 * a.L / a.sp + 0.32)) < 1e-9, L.name + ': the trip is out, bite and home');
      assert.ok(trip >= 0.4 && trip <= 7, L.name + ': a trip is watchable (' + trip.toFixed(2) + 's)');
    }
    assert.ok(ants.end <= 9, L.name + ': the first batch is not an endless march (' + ants.end.toFixed(2) + 's)');
  }
});

test('pippicnic: far trips are capped at about 6 s at 1x on the honey jar (L24)', () => {
  global.PicnicArt = require('../games/pippicnic/ui/art.js');
  const F = require('../games/pippicnic/ui/fx.js');
  const L = LEVELS[23], v = PicnicArt.layout(360, 400, L.rows[0].length, L.rows.length);
  let s = P.start(L), ants = null, seen = 0, capped = 0;
  for (const k of L.line) {
    const r = P.pick(s, k);
    assert.ok(r.ok, 'L24 tap ' + k);
    if (!ants) ants = new F.Ants(v, s.cells, r.log, L.pal); else ants.add(r.log);
    for (const a of ants.list.slice(seen)) {
      const trip = a.back - a.start;
      assert.ok(trip <= 6.0001, 'L24: 1x trip ' + trip.toFixed(2) + 's stays within 6 s');
      if (a.sp > ants.sp) capped++;
    }
    seen = ants.list.length;
    s = r.state;
  }
  assert.ok(P.won(s), 'L24 won');
  assert.ok(capped > 0, 'some far trip needed the cap (' + capped + ')');
  assert.ok(ants.list.some((a) => a.sp === ants.sp), 'near trips keep the steady 12 cells/s');
});

test('pippicnic: 2x plays the same walk in half the time; a settled win/loss gets a short finish', () => {
  global.PicnicArt = require('../games/pippicnic/ui/art.js');
  const F = require('../games/pippicnic/ui/fx.js');
  const L = LEVELS[0], v = PicnicArt.layout(360, 400, L.rows[0].length, L.rows.length);
  const s = P.start(L), r = P.pick(s, L.line[0]);
  const one = new F.Ants(v, s.cells, r.log, L.pal), two = new F.Ants(v, s.cells, r.log, L.pal);
  two.speed = 2;
  const run = (a) => { let t = 0; while (!a.done && t < 30) { a.step(1 / 60); t += 1 / 60; } assert.ok(a.done); return t; };
  const t1 = run(one), t2 = run(two);
  assert.ok(Math.abs(t1 - 2 * t2) < 0.05, '1x ' + t1.toFixed(2) + 's, 2x ' + t2.toFixed(2) + 's');
  const last = new F.Ants(v, s.cells, r.log, L.pal);
  last.step(1);
  last.finish(0.5);
  const left = last.end - last.t;
  assert.ok(left > 0.5, 'there is a walk left to hurry');
  let t = 0; while (!last.done && t < 2) { last.step(1 / 60); t += 1 / 60; }
  assert.ok(last.done && t <= 0.5 + 1 / 60, 'the short finish takes about 0.5s (' + t.toFixed(2) + 's)');
});

test('pippicnic: the page loads the files, sw.js caches them, code files under 40 KB, no inline script or style', () => {
  const html = fs.readFileSync(path.join(ROOT, 'games/pippicnic/index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const files = ['logic/grid.js', 'logic/picnic.js', 'logic/progress.js', 'data/levels.js', 'ui/art.js', 'ui/fx.js', 'ui/tray.js', 'ui/play.js', 'ui/zoom.js', 'ui/worlds.js',
    'css/base.css', 'css/board.css', 'css/tray.css', 'css/worlds.css'];
  for (const f of files) {
    assert.ok(html.includes(f), 'page loads ' + f);
    assert.ok(sw.includes("'./games/pippicnic/" + f + "'"), 'sw caches ' + f);
    if (!/^data\//.test(f)) assert.ok(fs.statSync(path.join(ROOT, 'games/pippicnic', f)).size < 40000, f + ' under 40 KB');
  }
  assert.ok(!/<script>[^<]/.test(html) && !/<style>/.test(html), 'no inline script or style');
  assert.ok(html.indexOf('logic/grid.js') < html.indexOf('logic/picnic.js'), 'grid rules load first');
});

test('pippicnic: a pick made while ants walk joins the run; the shown board ends equal to the rules', () => {
  global.PicnicArt = require('../games/pippicnic/ui/art.js');
  const F = require('../games/pippicnic/ui/fx.js');
  for (const L of [LEVELS[0], LEVELS[9], LEVELS[23]]) {
    const v = PicnicArt.layout(360, 400, L.rows[0].length, L.rows.length);
    let s = P.start(L), ants = null, cells0 = null, eaten = [];
    for (const k of L.line) {
      const r = P.pick(s, k);
      assert.ok(r.ok, L.name + ' tap ' + k);
      if (!ants) { ants = new F.Ants(v, s.cells, r.log, L.pal); cells0 = s.cells.slice(); } else ants.add(r.log);
      eaten = eaten.concat(r.log.map((e) => e.i));
      s = r.state;
      ants.step(0.2);
    }
    assert.ok(P.won(s), L.name + ' won by mid-run taps');
    assert.equal(new Set(eaten).size, eaten.length, L.name + ': no block eaten twice');
    let guard = 0;
    while (!ants.done && guard++ < 20000) ants.step(1 / 60);
    assert.ok(ants.done, L.name + ' the run ends');
    const shown = cells0.slice(); Object.keys(ants.gone).forEach((i) => { shown[i] = ''; });
    assert.deepEqual(shown, s.cells, L.name + ': shown board == rules board');
  }
});

test('pippicnic: no Undo left in the game', () => {
  for (const f of ['index.html', 'README.md', 'ui/play.js']) {
    const t = fs.readFileSync(path.join(ROOT, 'games/pippicnic', f), 'utf8').replace(/No Undo|There is no Undo/g, '');
    assert.ok(!/undo/i.test(t), f + ' has no Undo');
  }
});
