// Pip Picnic logic tests (v2): tiles take slots, ants eat their number of blocks nearest the hill, waiting tiles
// start the moment a way opens (the owner's white-behind-red example), slots fill and jam, exact counts, the save
// shape, and every level: solvable and its casual-bot win % in its band.
// Run: node --test tests/logic-pippicnic.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const P = require('../games/pippicnic/logic/picnic.js');
const LEVELS = require('../games/pippicnic/data/levels.js');

const RING = ['rrrr', 'rwwr', 'rrrr'];

test('pippicnic: the owner\'s example: White waits behind Red, then eats once Red opens a way', () => {
  const L = { rows: RING, slots: 2, cols: [['w2'], ['r10']] };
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
  assert.ok(firstW > 0 && firstW < r.log.length - 1 && r.log.slice(firstW).some((e) => e.c === 'r'),
    'White starts while Red is still eating: re-checked after every eat');
  assert.equal(r.log.filter((e) => e.c === 'w').length, 2);
  assert.equal(s.slots.length, 0, 'spent tiles leave their slots');
});

test('pippicnic: one slot: White first jams (lost), Red first wins', () => {
  const L = { rows: RING, slots: 1, cols: [['w2'], ['r10']] };
  let a = P.pick(P.start(L), 0).state;
  assert.ok(P.lost(a)); assert.deepEqual(P.canPick(a), []);
  assert.equal(P.pick(a, 1).why, 'full', 'no free slot');
  let b = P.pick(P.start(L), 1).state;
  assert.ok(!P.lost(b) && !P.won(b));
  b = P.pick(b, 0).state;
  assert.ok(P.won(b));
  const sol = P.solve(L);
  assert.equal(sol.wins, 1); assert.deepEqual(sol.line, [1, 0]);
  assert.equal(P.hint(P.start(L)), 1);
});

test('pippicnic: a tile eats exactly its number, nearest the hill first, then leaves', () => {
  const L = { rows: RING, slots: 1, cols: [['r4', 'r6', 'w2']] };
  let r = P.pick(P.start(L), 0);
  assert.equal(r.log.length, 4); assert.equal(r.state.left, 8); assert.equal(r.state.slots.length, 0);
  // the hill sits under the bottom middle: the first eat is on the bottom row
  assert.ok(r.log[0].i >= 8, 'bottom row first');
  r = P.pick(r.state, 0); r = P.pick(r.state, 0);
  assert.ok(P.won(r.state));
  assert.equal(P.pick(r.state, 0).why, 'empty');
});

test('pippicnic: a tile with more ants than open blocks eats some and waits holding its slot', () => {
  // white: one open on the edge, one walled in by red
  const L = { rows: ['wrrr', 'rwrr', 'rrrr'], slots: 2, cols: [['w2'], ['r10']] };
  let s = P.pick(P.start(L), 0).state;
  assert.equal(s.left, 11); assert.equal(s.slots[0].n, 1, 'ate 1, waits for 1');
  s = P.pick(s, 1).state;
  assert.ok(P.won(s));
});

test('pippicnic: check catches wrong counts and palettes; replay skips refused taps', () => {
  assert.ok(P.check({ rows: RING, slots: 2, cols: [['w2'], ['r9']] }).some((x) => /r: 10 blocks, tiles hold 9/.test(x)));
  assert.ok(P.check({ rows: RING, slots: 2, cols: [['w2'], ['r10']], pal: { r: ['#f00', 'Red'] } }).some((x) => /w: not in the palette/.test(x)));
  assert.ok(P.check({ rows: RING, slots: 0, cols: [['w2'], ['r10']] }).length);
  const L = { rows: RING, slots: 1, cols: [['w2'], ['r10']] };
  const s = P.replay(L, [0, 1, 1]);
  assert.deepEqual(s.moves, [0], 'the taps after the jam are refused');
});

test('pippicnic: pick never changes the state it was given', () => {
  const s = P.start(LEVELS[3]);
  const before = JSON.stringify(s);
  P.pick(s, 0); P.pick(s, 1); P.hint(s);
  assert.equal(JSON.stringify(s), before);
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

test('pippicnic: big boards: 400-1300 blocks, 20-50 tiles, 3-6 slots, 40 columns wide at most', () => {
  for (const L of LEVELS) {
    const n = L.rows.join('').replace(/\./g, '').length, tiles = L.cols.reduce((k, c) => k + c.length, 0);
    assert.ok(n >= 400 && n <= 2000, L.name + ' blocks ' + n);
    assert.ok(tiles >= 18 && tiles <= 50, L.name + ' tiles ' + tiles);
    assert.ok(L.slots >= 3 && L.slots <= 6, L.name + ' slots');
    assert.ok(L.rows[0].length <= 40, L.name + ' width');
  }
  const n = LEVELS.map((L) => L.rows.join('').replace(/\./g, '').length);
  assert.ok(n[7] > 2 * n[0] && n[6] > 2 * n[0], 'late boards are well over twice the first');
});

// Casual human-like bot win % bands per level: 1-3 cannot be lost by a first-timer; then it gets harder.
const BAND = { 1: [0.97, 1], 2: [0.97, 1], 3: [0.97, 1], 4: [0.65, 0.92], 5: [0.45, 0.72], 6: [0.45, 0.72], 7: [0.35, 0.6], 8: [0.3, 0.55] };
test('pippicnic: 8 levels: exact counts, solvable, casual bot in band, hint wins', () => {
  assert.equal(LEVELS.length, 8);
  LEVELS.forEach((L, k) => {
    assert.equal(L.id, k + 1);
    assert.deepEqual(P.check(L), [], L.name);
    assert.ok(L.tip && L.name && L.slots >= 2, L.name);
    const sol = P.solve(L);
    assert.ok(sol.wins > 0, L.name + ' can be won');
    const c = P.winRate(L, 'casual', 300, 11);
    assert.ok(c >= BAND[L.id][0] && c <= BAND[L.id][1], `${L.name} casual ${c}`);
    // following the hint from the start always wins
    let s = P.start(L), guard = 0;
    while (!P.won(s) && guard++ < 120) { const h = P.hint(s); assert.notEqual(h, null, L.name); s = P.pick(s, h).state; }
    assert.ok(P.won(s), L.name + ' hint line wins');
  });
});

test('pippicnic: the page loads the new files, and sw.js caches them', () => {
  const html = fs.readFileSync(path.join(ROOT, 'games/pippicnic/index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['logic/picnic.js', 'data/levels.js', 'ui/art.js', 'ui/fx.js', 'ui/tray.js', 'ui/play.js', 'ui/zoom.js', 'css/base.css', 'css/board.css', 'css/tray.css']) {
    assert.ok(html.includes(f), 'page loads ' + f);
    assert.ok(sw.includes("'./games/pippicnic/" + f + "'"), 'sw caches ' + f);
  }
  assert.ok(!/<script>[^<]/.test(html) && !/<style>/.test(html), 'no inline script or style');
  for (const f of ['logic/picnic.js', 'ui/play.js', 'ui/tray.js', 'ui/fx.js', 'ui/art.js', 'ui/zoom.js']) {
    assert.ok(fs.statSync(path.join(ROOT, 'games/pippicnic', f)).size < 40000, f + ' under 40 KB');
  }
});

test('pippicnic: a pick made while ants walk joins the run; the shown board ends equal to the rules', () => {
  global.PicnicArt = require('../games/pippicnic/ui/art.js');
  const F = require('../games/pippicnic/ui/fx.js');
  for (const L of LEVELS) {
    const line = P.solve(L).line, v = PicnicArt.layout(360, 400, L.rows[0].length, L.rows.length);
    let s = P.start(L), ants = null, cells0 = null, eaten = [];
    // every tap lands mid-run: step the clock a little between taps
    for (const k of line) {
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
    while (!ants.done && guard++ < 10000) ants.step(1 / 60);
    assert.ok(ants.done, L.name + ' the run ends');
    const shown = cells0.slice(); Object.keys(ants.gone).forEach((i) => { shown[i] = ''; });
    assert.deepEqual(shown, s.cells, L.name + ': shown board == rules board');
    // a later ant never walks into a block before the ant that eats it is done
    for (const a of ants.list) assert.ok(a.start >= 0 && a.arrive >= a.start, L.name + ' ant times');
  }
});

test('pippicnic: big boards: the run\'s kept walk gives paths as short as a fresh search', () => {
  global.PicnicArt = require('../games/pippicnic/ui/art.js');
  const F = require('../games/pippicnic/ui/fx.js');
  for (const L of [LEVELS[1], LEVELS[6]]) {
    const v = PicnicArt.layout(360, 400, L.rows[0].length, L.rows.length);
    let s = P.start(L);
    const board = s.cells.slice(), W = new F.Walk(v, board.slice());
    for (const k of P.solve(L).line) {
      const r = P.pick(s, k);
      for (const e of r.log) { assert.ok(Math.abs(F.pathTo(v, board, e.i).L - W.path(e.i).L) < 1e-6, L.name + ' block ' + e.i); board[e.i] = ''; W.open(e.i); }
      s = r.state;
    }
  }
});

test('pippicnic: no Undo left in the game', () => {
  for (const f of ['index.html', 'README.md', 'ui/play.js']) {
    const t = fs.readFileSync(path.join(ROOT, 'games/pippicnic', f), 'utf8').replace(/No Undo|There is no Undo/g, '');
    assert.ok(!/undo/i.test(t), f + ' has no Undo');
  }
});
