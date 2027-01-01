// Pip Picnic logic tests (v4): the column queue (only each column's front card is takeable, the cards behind are
// face-down), the tray parts (ice, lock + key, linked pair, extra slot), the buried-tile trap, the v2/v3 rules that
// stay (waiting tiles start the moment a way opens, slots jam, exact counts, the fast settle), the fixed palette
// (no two colours of a level closer than CIEDE2000 20), Worlds / stars / old saves, and every level: 3-5 columns, its
// win line wins, the solver proves a win, Hint from the start wins, the casual-bot win % sits in its band.
// Run: node --test tests/logic-pippicnic.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const P = require('../games/pippicnic/logic/picnic.js');
const G = require('../games/pippicnic/logic/grid.js');
const R = require('../games/pippicnic/logic/progress.js');
const D = require('../games/pippicnic/logic/generate.js');
const LEVELS = require('../games/pippicnic/data/levels.js');
const C = require('../tools/pippicnic-colors.js');
const PLAN = require('../tools/pippicnic-plan.js');

const RING = ['rrrr', 'rwwr', 'rrrr'];
// a queue: one space-separated token list per column, front first (an empty string is an empty column)
const tray = (...cols) => ({ cols });

test('pippicnic: the owner\'s example: White waits behind Red, then eats once Red opens a way', () => {
  const L = { rows: RING, slots: 2, tray: tray('w2', 'r10') };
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
  const L = { rows: RING, slots: 1, tray: tray('w2', 'r10') };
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
  const L = { rows: RING, slots: 1, tray: tray('r4', 'r6', 'w2') };
  let r = P.pick(P.start(L), 0);
  assert.equal(r.log.length, 4); assert.equal(r.state.left, 8); assert.equal(r.state.slots.length, 0);
  assert.ok(r.log[0].i >= 8, 'bottom row first: the hill sits under the bottom middle');
  r = P.pick(r.state, 1); r = P.pick(r.state, 2);
  assert.ok(P.won(r.state));
  assert.equal(P.pick(r.state, 0).why, 'empty');
});

test('pippicnic: a tile with more ants than open blocks eats some and waits holding its slot', () => {
  const L = { rows: ['wrrr', 'rwrr', 'rrrr'], slots: 2, tray: tray('w2', 'r10') };
  let s = P.pick(P.start(L), 0).state;
  assert.equal(s.left, 11); assert.equal(s.slots[0].n, 1, 'ate 1, waits for 1');
  assert.equal(s.slots[0].total, 2, 'the slot remembers the whole tile for its progress mark');
  s = P.pick(s, 1).state;
  assert.ok(P.won(s));
});

test('pippicnic: queue: only the front card of a column can be taken; taking it promotes the next at once', () => {
  const L = { rows: ['rrrrrrrrrrrr'], slots: 6, tray: tray('r2', 'r2', 'r2 r2', 'r2 r2') };
  assert.deepEqual(P.check(L), []);
  let s = P.start(L);
  assert.deepEqual(P.canPick(s), [0, 1, 2, 3], 'one front per column, 4 columns');
  assert.deepEqual(P.status(s), ['open', 'open', 'open', 'open']);
  assert.equal(P.leftIn(s, 2), 2);
  s = P.pick(s, 2).state;
  assert.equal(s.g[2], 1, 'the column head advanced');
  assert.equal(P.leftIn(s, 2), 1);
  assert.deepEqual(P.canPick(s), [0, 1, 2, 3], 'the promoted card is the new front');
  assert.equal(P.tileAt(s, 2).tiles[0].n, 2);
  s = P.pick(s, 2).state;
  assert.equal(P.leftIn(s, 2), 0);
  assert.equal(P.status(s)[2], 'empty', 'an empty column stays empty');
  assert.ok(!P.canPick(s).includes(2));
  assert.equal(P.pick(s, 2).why, 'empty');
});

test('pippicnic: ice melts once 2 tiles have been taken anywhere, not just next to it', () => {
  const L = { rows: ['rrrrrr'], slots: 6, tray: tray('r2*', 'r2', 'r2') };
  let s = P.start(L);
  assert.equal(P.status(s)[0], 'frozen');
  assert.equal(P.pick(s, 0).why, 'frozen');
  s = P.pick(s, 1).state;
  assert.equal(P.status(s)[0], 'frozen', 'one tile taken: still frozen');
  assert.equal(s.took, 1);
  s = P.pick(s, 2).state;
  assert.equal(P.status(s)[0], 'open', 'two tiles taken: thawed');
  assert.ok(P.pick(s, 0).ok);
});

test('pippicnic: a lock opens once its key card has left its column', () => {
  const L = { rows: ['rrrrrr'], slots: 6, tray: tray('r2L1', 'r2', 'r2K1') };
  assert.deepEqual(P.check(L), []);
  assert.ok(P.check({ rows: ['rr'], slots: 2, tray: tray('r1L2', 'r1') }).some((x) => /lock 2 has no key/.test(x)));
  let s = P.start(L);
  assert.equal(P.status(s)[0], 'locked');
  assert.equal(P.pick(s, 0).why, 'locked');
  s = P.pick(s, 1).state;
  assert.equal(P.status(s)[0], 'locked', 'the key card is still in the tray');
  s = P.pick(s, 2).state;
  assert.equal(P.status(s)[0], 'open', 'key gone: the lock opens');
});

test('pippicnic: a linked pair is one card, takes both tiles, needs 2 free slots', () => {
  const L = { rows: ['rrrrwwww'], slots: 2, tray: tray('r4=w4') };
  assert.deepEqual(P.check(L), []);
  let s = P.start(L);
  const r = P.pick(s, 0);
  assert.ok(r.ok); assert.equal(r.tiles.length, 2);
  assert.deepEqual(r.tiles.map((t) => t.c), ['r', 'w']);
  assert.ok(P.won(r.state));
  // one free slot: refused; no free slot: full
  const L2 = { rows: ['rrrrwwwwkk'], slots: 2, tray: tray('k2', 'r4=w4') };
  s = P.start(L2); s.slots = [{ c: 'k', n: 1, total: 1, id: 99 }];
  assert.equal(P.pick(s, 1).why, 'pair');
  s.slots = [{ c: 'k', n: 1, total: 1, id: 99 }, { c: 'k', n: 1, total: 1, id: 100 }];
  assert.equal(P.pick(s, 1).why, 'full');
  assert.ok(P.check({ rows: ['rr'], slots: 2, tray: tray('r1=') }).length, 'a pair token needs two tiles');
});

test('pippicnic: an extra slot needs no slot, adds one for the rest of the level, at most 6 and 2 a level', () => {
  const L = { rows: RING, slots: 1, tray: tray('w2', 'r4', '+', 'r6') };
  assert.deepEqual(P.check(L), []);
  let s = P.pick(P.start(L), 0).state;          // White waits in the only slot
  assert.ok(!P.lost(s), 'not lost: the blanket is still takeable with a full slot row');
  assert.deepEqual(P.canPick(s), [2], 'with the slot full, only the blanket can be tapped');
  s = P.pick(s, 2).state;
  assert.equal(s.cap, 2); assert.equal(P.extrasLeft(s), 0);
  s = P.pick(s, 1).state; s = P.pick(s, 3).state;
  assert.ok(P.won(s));
  // early or late matters: take the blanket last and the White jam is a loss
  const late = { rows: RING, slots: 1, tray: tray('w2', 'r4 +', 'r6') };
  assert.ok(P.lost(P.pick(P.start(late), 0).state), 'blanket behind Red: White first jams');
  assert.equal(P.solve(late).wins, 1);
  assert.ok(P.check({ rows: RING, slots: 5, tray: tray('w2 r10', '+ +') }).some((x) => /extra/.test(x)), 'never above 6');
  assert.ok(P.check({ rows: RING, slots: 1, tray: tray('w2 r10', '+ +', '+') }).some((x) => /extra/.test(x)), 'at most 2');
});

test('pippicnic: a blanket is takeable with every slot full, adds one slot and never goes above 6', () => {
  const L = { rows: ['rrrrrr'], slots: 2, tray: tray('+', 'r2', 'r2', 'r2') };
  assert.deepEqual(P.check(L), []);
  let s = P.start(L);
  // Fill both slots with waiting tiles: free = 0, but the blanket is still a legal tap.
  s.slots = [{ c: 'w', n: 1, total: 1, id: 90 }, { c: 'w', n: 1, total: 1, id: 91 }];
  assert.equal(s.cap - s.slots.length, 0);
  assert.ok(P.canPick(s).includes(0), 'the blanket is takeable with all slots full');
  let r = P.pick(s, 0);
  assert.ok(r.ok, r.why); assert.equal(r.state.cap, 3, 'adds one slot');
  assert.equal(r.state.slots.length, 2, 'it uses no slot');
  // At the cap of 6 a further blanket leaves it at 6, never 7.
  s = P.start(L); s.cap = 6;
  s.slots = [0, 1, 2, 3, 4, 5].map((i) => ({ c: 'r', n: 1, total: 1, id: 100 + i }));
  r = P.pick(s, 0);
  assert.ok(r.ok, r.why); assert.equal(r.state.cap, 6, 'never above 6');
});
test('pippicnic: the buried-tile trap: a wrong early pick buries the colour you need', () => {
  const L = { rows: RING, slots: 1, tray: tray('w2', 'r4', 'r6') };
  assert.deepEqual(P.check(L), []);
  assert.deepEqual(P.solve(L).line, [1, 0, 2]);
  assert.ok(P.lost(P.pick(P.start(L), 0).state), 'White first: stuck with Red 6 still in its column');
});

test('pippicnic: check catches wrong counts and palettes; replay skips refused taps; pick never changes its state', () => {
  assert.ok(P.check({ rows: RING, slots: 2, tray: tray('w2', 'r9') }).some((x) => /r: 10 blocks, tiles hold 9/.test(x)));
  assert.ok(P.check({ rows: RING, slots: 2, tray: tray('w2', 'r10'), pal: { r: ['#f00', 'Red'] } }).some((x) => /w: not in the palette/.test(x)));
  assert.ok(P.check({ rows: RING, slots: 0, tray: tray('w2', 'r10') }).length);
  assert.ok(P.check({ rows: RING, slots: 2, tray: { cols: 'r2 r2' } }).length, 'cols must be a list of columns');
  const s = P.replay({ rows: RING, slots: 1, tray: tray('w2', 'r10') }, [0, 1, 1]);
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
  assert.ok(C.de('#8a5a33', '#b9844a') < 20, 'brown and light brown were too close');
  assert.deepEqual(C.close(C.PAL), [], 'every palette pair is 20 or more apart');
  for (const L of LEVELS) {
    const ks = Object.keys(L.pal);
    assert.ok(ks.length <= C.MAX, L.name + ' has ' + ks.length + ' colours');
    ks.forEach((k) => assert.deepEqual(L.pal[k], C.PAL[k], L.name + ' ' + k + ' is the fixed palette colour'));
    assert.deepEqual(C.close(L.pal), [], L.name + ': colours too close');
  }
});

test('pippicnic: 24 levels in 4 Worlds of 6: 3-5 columns, exact counts, solver wins, line wins, Hint wins, bot in band', () => {
  assert.equal(LEVELS.length, 24);
  LEVELS.forEach((L, k) => {
    const cfg = PLAN[k];
    assert.equal(L.id, k + 1); assert.equal(L.world, Math.floor(k / 6) + 1);
    assert.deepEqual(P.check(L), [], L.name);
    assert.ok(L.tip && L.name && L.slots >= 2, L.name);
    const gr = G.parse(L.tray);
    assert.ok(gr.w >= 3 && gr.w <= 5, L.name + ' has 3-5 columns (' + gr.w + ')');
    assert.equal(gr.w, PLAN.columns(L.slots), L.name + ' columns = slots + 1, clamped to 3-5');
    // the parts the plan asks for are there (mystery and rocks are gone)
    const cards = gr.cards.slice(1), has = { ice: cards.filter((x) => x.ice).length, lock: cards.filter((x) => x.lock).length,
      pair: cards.filter((x) => x.tiles.length > 1).length, extra: cards.filter((x) => x.x).length };
    for (const p of Object.keys(has)) assert.equal(has[p], (cfg.parts || {})[p] || 0, L.name + ' ' + p);
    // the solver proves a win from the start
    const solved = P.solve(L, 200000);
    assert.equal(solved.wins, 1, L.name + ' solver wins');
    // the stored line is a legal sequence of front taps and wins
    let s = P.start(L);
    for (const c of L.line) {
      assert.ok(c >= 0 && c < gr.w, L.name + ' line column ' + c);
      assert.ok(P.tileAt(s, c), L.name + ' line taps a column with a front card');
      const r = P.pick(s, c);
      assert.ok(r.ok, L.name + ' line tap ' + c + ' ' + r.why); s = r.state;
    }
    assert.ok(P.won(s), L.name + ' line wins');
    // Hint follows the line and wins
    s = P.start(L);
    let guard = 0;
    while (!P.won(s) && guard++ < 150) { const h = P.hint(s, 200, L.line); assert.notEqual(h, null, L.name); s = P.pick(s, h).state; }
    assert.ok(P.won(s), L.name + ' hint line wins');
    const c = P.winRate(L, 'casual', 300, 11);
    assert.ok(c >= cfg.band[0] && c <= cfg.band[1], `${L.name} casual ${c} not in ${cfg.band}`);
  });
  // every World ends on its hardest level
  for (let w = 1; w <= 4; w++) {
    const b = PLAN.filter((c) => c.world === w).map((c) => c.band[0]);
    assert.equal(Math.min(...b), b[5], 'World ' + w + ' ends hardest');
  }
});

test('pippicnic: face-up cards carry ant counts; look-ahead is at most 2 and the rest is hidden', () => {
  for (const L of LEVELS) {
    const gr = G.parse(L.tray);
    let s = P.start(L);
    for (let c = 0; c < gr.w; c++) {
      const look = G.look(gr, s.g, c, 2);
      assert.equal(look.front, G.front(gr, s.g, c), L.name + ' column ' + c + ' front');
      assert.ok(look.peek.length <= 2, L.name + ' at most two look-ahead cards');
      assert.equal(look.hidden, Math.max(0, gr.cols[c].length - s.g[c] - 1 - look.peek.length), L.name + ' hidden count');
      assert.deepEqual(look.peek, gr.cols[c].slice(s.g[c] + 1, s.g[c] + 1 + look.peek.length), L.name + ' look-ahead order');
      for (const card of [look.front].concat(look.peek)) {
        if (!card || card.x) continue;
        for (const u of card.tiles) assert.ok(Number.isInteger(u.n) && u.n > 0, L.name + ' a face-up tile has its ant count');
      }
    }
    // Taking the front promotes the next card; the look-ahead window moves with it.
    let c = P.canPick(s).find((c) => gr.cols[c].length >= 4);
    if (c != null) {
      const before = G.look(gr, s.g, c, 2), r = P.pick(s, c);
      assert.ok(r.ok, L.name + ' tap a column with look-ahead');
      const after = G.look(gr, r.state.g, c, 2);
      assert.equal(after.front, before.peek[0], L.name + ' next card becomes the front');
      assert.equal(after.peek[0], before.peek[1], L.name + ' look-ahead advances');
      assert.equal(after.hidden, Math.max(0, before.hidden - 1), L.name + ' one hidden card is now shown');
      s = r.state;
    }
  }
});

test('pippicnic: casual-bot difficulty rises through L4-L6 (no easy dip)', () => {
  const rates = [4, 5, 6].map((id) => P.winRate(LEVELS[id - 1], 'casual', 300, 11));
  assert.ok(rates[0] < 0.95, `L4 is below the old 96% (${rates[0]})`);
  assert.ok(rates[0] > rates[1], `L4 (${rates[0]}) is easier than L5 (${rates[1]})`);
  assert.ok(rates[1] > rates[2], `L5 (${rates[1]}) is easier than L6 (${rates[2]})`);
  assert.ok(rates[2] < 0.8, `L6 (${rates[2]}) leads into L7 at about 73%`);
});

test('pippicnic: random levels are seeded, dealt by the shared column dealer and solver-checked', () => {
  const realSolve = P.solve;
  let calls = 0;
  P.solve = function () { calls++; return realSolve.apply(P, arguments); };
  let a, b;
  try {
    a = D.generate(12345, LEVELS, 'random');
    b = D.generate(12345, LEVELS, 'random');
  } finally { P.solve = realSolve; }
  assert.ok(calls > 0, 'the generator runs the solver');
  assert.ok(a, 'seed 12345 deals a level');
  assert.deepEqual(a, b, 'same seed: the same level');
  assert.equal(a.gen.kind, 'random');
  assert.ok(a.gen.states > 0, 'the solver visited states');
  assert.deepEqual(P.check(a), [], 'exact tile counts, parts and slot cap');
  assert.equal(a.tray.cols.length, G.columns(a.slots), 'built on the column dealer');
  assert.ok(P.won(P.replay(a, a.line)), 'the dealt line wins by construction');
  assert.equal(P.solve(a).wins, 1, 'and the solver proves it');
  const c = D.generate(54321, LEVELS, 'random');
  assert.ok(c, 'another seed deals a level');
  assert.notDeepEqual(c.tray, a.tray, 'a different seed changes the deal');
  assert.ok(D.generate(2723777243, LEVELS, 'random'), 'a full-part deal that needs retries still returns a winnable level');
});

test('pippicnic: daily uses the local date as its seed, is the same all day and solves on 31 days', () => {
  const day = new Date(2027, 0, 1, 23, 59);
  assert.equal(D.dateKey(day), '20270101');
  assert.equal(D.dailySeed(day), D.dailySeed(new Date(2027, 0, 1, 0, 1)), 'time of day does not matter');
  assert.notEqual(D.dailySeed(day), D.dailySeed(new Date(2027, 0, 2)), 'the next day differs');
  const a = D.daily(day, LEVELS), b = D.daily(new Date(2027, 0, 1), LEVELS);
  assert.deepEqual(a, b, 'same date: the same level');
  assert.equal(a.gen.kind, 'daily'); assert.equal(a.gen.date, '20270101');
  assert.equal(a.gen.seed, D.dailySeed(day), 'the date is the seed');
  assert.deepEqual(P.check(a), []);
  for (let i = 0; i < 31; i++) {
    const g = D.daily(new Date(2027, 0, 1 + i), LEVELS);
    assert.ok(g, 'day ' + i + ' dealt');
    assert.deepEqual(P.check(g), [], 'day ' + i + ' is valid');
    assert.ok(P.won(P.replay(g, g.line)), 'day ' + i + ' line wins');
    assert.equal(P.solve(g).wins, 1, 'day ' + i + ' solver wins');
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
  // a save from the grid tray (tray 2): clears and stars stay, the taps of the level in play drop (other cells now)
  st = store({ 'og.pippicnic.v3': JSON.stringify({ done: { 1: true, 2: true }, stars: { 1: 3, 2: 2 }, cur: 3, moves: [4, 9], hints: 1, tray: 2 }) });
  s = R.load(st, LEVELS);
  assert.deepEqual(s.done, { 1: true, 2: true }); assert.deepEqual(s.stars, { 1: 3, 2: 2 });
  assert.equal(s.cur, 3); assert.deepEqual(s.moves, [], 'grid-tray taps dropped'); assert.equal(s.hints, 0); assert.equal(s.tray, R.TRAY);
  s = R.load(store({ 'og.pippicnic.v3': JSON.stringify({ done: { 1: true }, stars: { 1: 3 }, cur: 2, moves: [3], hints: 1, tray: R.TRAY }) }), LEVELS);
  assert.deepEqual(s.moves, [3], 'taps on the current queue stay'); assert.equal(s.hints, 1);
});

test('pippicnic: a random/daily game in play is saved by seed and restored without touching campaign progress', () => {
  const store = (o) => { const m = Object.assign({}, o); return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, m }; };
  const base = { done: { 1: true }, stars: { 1: 3 }, cur: 1, moves: [], hints: 0, tray: R.TRAY, speed: 1 };
  let s = R.load(store({ 'og.pippicnic.v3': JSON.stringify(Object.assign({}, base, { gen: { kind: 'daily', seed: 580993474, date: '20261231', moves: [1, 2, 1], hints: 1 } })) }), LEVELS);
  assert.deepEqual(s.gen, { kind: 'daily', seed: 580993474, date: '20261231', moves: [1, 2, 1], hints: 1 });
  assert.deepEqual(s.done, { 1: true }, 'campaign clears are separate');
  s = R.load(store({ 'og.pippicnic.v3': JSON.stringify(Object.assign({}, base, { gen: { kind: 'random', seed: 42, moves: [0], hints: 0 } })) }), LEVELS);
  assert.deepEqual(s.gen, { kind: 'random', seed: 42, date: null, moves: [0], hints: 0 });
  s = R.load(store({ 'og.pippicnic.v3': JSON.stringify(Object.assign({}, base, { gen: { kind: 'bogus', seed: 42 } })) }), LEVELS);
  assert.equal(s.gen, null, 'an unknown mode is ignored');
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

test('pippicnic: ants walk at an ant\'s pace with 3-8 s trips and no board-size floor', () => {
  global.PicnicArt = require('../games/pippicnic/ui/art.js');
  const F = require('../games/pippicnic/ui/fx.js');
  for (const L of [LEVELS[0], LEVELS[8], LEVELS[23]]) {
    const v = PicnicArt.layout(360, 400, L.rows[0].length, L.rows.length);
    const s = P.start(L), r = P.pick(s, L.line[0]);
    assert.ok(r.ok, L.name + ' first tap');
    const ants = new F.Ants(v, s.cells, r.log, L.pal);
    assert.equal(ants.sp, 4 * v.cell, L.name + ': pace is 4 cells/s');
    assert.equal(ants.rate, 1, L.name + ': no whole-run compression');
    assert.ok(ants.list.length > 0);
    for (const a of ants.list) {
      const trip = a.back - a.start;
      assert.ok(Math.abs(trip - (2 * a.L / a.sp + 0.32)) < 1e-9, L.name + ': the trip is out, bite and home');
      assert.ok(trip >= 2.99 && trip <= 8.01, L.name + ': a trip is watchable (' + trip.toFixed(2) + 's)');
      assert.equal(a.body, L.pal[a.e.c][0], L.name + ': the ant wears its tile colour');
    }
    assert.ok(ants.end <= 14, L.name + ': the first batch is not an endless march (' + ants.end.toFixed(2) + 's)');
  }
});

test('pippicnic: every trip stays 3-8 s at 1x on the honey jar (L24)', () => {
  global.PicnicArt = require('../games/pippicnic/ui/art.js');
  const F = require('../games/pippicnic/ui/fx.js');
  const L = LEVELS[23], v = PicnicArt.layout(360, 400, L.rows[0].length, L.rows.length);
  let s = P.start(L), ants = null, seen = 0, slower = 0, faster = 0;
  for (const k of L.line) {
    const r = P.pick(s, k);
    assert.ok(r.ok, 'L24 tap ' + k);
    if (!ants) ants = new F.Ants(v, s.cells, r.log, L.pal); else ants.add(r.log);
    for (const a of ants.list.slice(seen)) {
      const trip = a.back - a.start;
      assert.ok(trip >= 2.99 && trip <= 8.01, 'L24: 1x trip ' + trip.toFixed(2) + 's stays 3-8 s');
      if (a.sp > ants.sp) faster++;
      if (a.sp < ants.sp) slower++;
    }
    seen = ants.list.length;
    s = r.state;
  }
  assert.ok(P.won(s), 'L24 won');
  assert.ok(faster > 0, 'long trips speed up to stay under 8 s (' + faster + ')');
  assert.ok(slower > 0, 'short trips slow down to last at least 3 s (' + slower + ')');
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
  const files = ['logic/grid.js', 'logic/picnic.js', 'logic/generate.js', 'logic/progress.js', 'data/levels.js', 'ui/art.js', 'ui/fx.js', 'ui/tray.js', 'ui/play.js', 'ui/zoom.js', 'ui/worlds.js',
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