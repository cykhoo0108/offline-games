// Pip Atlas logic: codes, the deal, shapes, moles, the 12 goal scorers, coins, tallies, a game's phases, saves.
const test = require('node:test');
const assert = require('node:assert');
const A = require('../games/pipatlas/logic/game.js');
const T = require('../games/pipatlas/data/targets.js');
const B = require('../tools/pipatlas-bot.js');
const D = A.D, N = A.N;

// A grid from 11 rows of text (. empty), on top of a map's landmarks.
function grid(rows, map) {
  const g = A.newGrid(map || 'A');
  rows.forEach((r, y) => { for (let x = 0; x < N; x++) if (r[x] && r[x] !== '.') g[y * N + x] = r[x]; });
  return g;
}
const blank = () => A.newGrid('A');
const empty = () => { const g = []; for (let i = 0; i < N * N; i++) g.push('.'); return g; };

test('codes: ATL-1234 form, typed digits, daily is the same all day', () => {
  assert.ok(A.codeOk('ATL-4827'));
  assert.ok(!A.codeOk('ATL-0827') && !A.codeOk('ATL-482') && !A.codeOk('4827'));
  assert.strictEqual(A.cleanCode('48 27'), 'ATL-4827');
  assert.strictEqual(A.cleanCode('0123'), null);
  assert.strictEqual(A.cleanCode('12'), null);
  for (let i = 0; i < 50; i++) assert.ok(A.codeOk(A.randomCode()));
  const d = A.dailyCode('2026-12-28');
  assert.deepStrictEqual(d, A.dailyCode('2026-12-28'));
  assert.ok(A.codeOk(d.code) && d.map === 'A');
  assert.strictEqual(A.dailyCode('2026-12-29').map, 'B');
});

test('deal: the same code deals the same game; one goal a group; seasons fill their time', () => {
  for (let n = 1000; n < 1400; n += 7) {
    const code = 'ATL-' + n, a = A.deal(code), b = A.deal(code);
    assert.deepStrictEqual(a, b);
    'ABCD'.split('').forEach((k) => assert.strictEqual(A.GOAL[a.goals[k]].g, k));
    const moles = [];
    a.seasons.forEach((s, si) => {
      const t = A.timeAt(a, si, s.length);
      assert.ok(t >= D.SEASONS[si].time, 'season ' + si + ' reaches its time');
      assert.ok(A.timeAt(a, si, s.length - 1) < D.SEASONS[si].time, 'the last card is the one that ends it');
      s.forEach((id) => { if (A.CARD[id].mole) moles.push(id); });
    });
    assert.strictEqual(new Set(moles).size, moles.length, 'a mole card flips once at most');
  }
  assert.notDeepStrictEqual(A.deal('ATL-1000').seasons, A.deal('ATL-1001').seasons);
});

test('shapes: turns, flips, distinct ways, the hold square, anchors stay inside', () => {
  assert.strictEqual(A.orients(A.CARD.hedge.s).length, 8);
  assert.strictEqual(A.orients(A.CARD.pond.s).length, 1);
  assert.strictEqual(A.orients(A.CARD.lake.s).length, 1);
  assert.strictEqual(A.orients(A.CARD.ridge.s).length, 2);
  assert.strictEqual(A.orients(A.CARD.creek.s).length, 4);
  const c = A.CARD.hedge.s;
  assert.deepStrictEqual(A.turn(A.turn(A.turn(A.turn(c)))), A.norm(c));
  assert.deepStrictEqual(A.flip(A.flip(c)), A.norm(c));
  assert.deepStrictEqual(A.size(A.CARD.ridge.s), { w: 4, h: 1 });
  assert.deepStrictEqual(A.hold(A.CARD.orchard.s), [1, 0]);
  assert.deepStrictEqual(A.anchorAt(A.CARD.ridge.s, 10, 10), { x: 7, y: 10 });
  assert.deepStrictEqual(A.anchorAt(A.CARD.ridge.s, 0, 0), { x: 0, y: 0 });
  assert.deepStrictEqual(A.anchorAt(A.CARD.orchard.s, 5, 5), { x: 4, y: 5 });
});

test('fits: on the map and on empty squares only (hills are not empty)', () => {
  const g = blank();
  assert.ok(A.fits(g, A.CARD.ridge.s, 0, 0));
  assert.ok(!A.fits(g, A.CARD.ridge.s, 8, 0), 'off the edge');
  assert.ok(!A.fits(g, A.CARD.ridge.s, 0, 2), 'over the hill at 2,2');
  const spots = A.spots(g, A.CARD.pond.s);
  assert.ok(spots.length > 50 && spots.every((s) => A.fits(g, s.cells, s.x, s.y)));
  // a full map: no room, so the card gives 1 square of any land
  const full = g.map((t) => (t === '.' ? 'w' : t)); full[0] = '.';
  const off = A.option(full, 'hedge');
  assert.ok(off.free && off.lands === 'wfav' && off.cells.length === 1);
  assert.ok(!A.option(blank(), 'hedge').free);
  assert.ok(A.option(blank(), 'hamlet').coin);
});

test('moles dig from their corner, the same way on every map', () => {
  const g = empty();
  const mob = A.moleCells(g, 'mob');   // top right, then down
  assert.strictEqual(mob.length, 4);
  assert.ok(mob.every((i) => i % N >= 9 && Math.floor(i / N) <= 2), 'top right: ' + mob);
  const tun = A.moleCells(g, 'tunnel');   // bottom left, then across
  assert.ok(tun.every((i) => i % N <= 2 && Math.floor(i / N) >= 9), 'bottom left: ' + tun);
  const heap = A.moleCells(g, 'heap');
  assert.ok(heap.every((i) => i % N <= 2 && Math.floor(i / N) <= 1), 'top left: ' + heap);
  const dig = A.moleCells(g, 'dig');
  assert.ok(dig.every((i) => i % N >= 8 && Math.floor(i / N) >= 8), 'bottom right: ' + dig);
  // the corner taken: the next spot down the walk
  g[A.idx(10, 0)] = 'w';
  const mob2 = A.moleCells(g, 'mob');
  assert.ok(mob2.length === 4 && mob2.indexOf(A.idx(10, 0)) < 0 && mob2.every((i) => g[i] === '.'));
  // no room: 1 mole on the first empty square of the walk
  const full = g.map(() => 'w'); full[A.idx(4, 4)] = '.';
  assert.deepStrictEqual(A.moleCells(full, 'mob'), [A.idx(4, 4)]);
  assert.deepStrictEqual(A.moleCells(full.map(() => 'w'), 'mob'), []);
});

test('goal scorers: each counts what its card says', () => {
  const S = A.SCORE;
  assert.strictEqual(S.rows(grid(['www', 'ww', '.w.w.w'])).stars, 4);
  // deep: woods with every neighbour filled (map edge counts as filled)
  assert.strictEqual(S.deep(grid(['www', 'www', 'www'])).stars, 4);
  assert.strictEqual(S.deep(grid(['...', '.w.'])).stars, 0);
  assert.strictEqual(S.edge(grid(['w.w', '...', 'w..', '.w.'])).stars, 3);
  // ponds: lakes of 2 to 4
  assert.strictEqual(S.ponds(grid(['aa.aaaaa', '........', 'a', '', 'aaa'])).stars, 6);
  // wet: farm next to water and water next to farm
  assert.strictEqual(S.wet(grid(['fa', 'f.'])).stars, 2);
  assert.strictEqual(S.wide(grid(['ffff', '', 'fff.f'])).stars, 3);
  // market: 2 x 2 blocks of homes, no square used twice
  assert.strictEqual(S.market(grid(['vvv', 'vvv'])).stars, 3);
  assert.strictEqual(S.market(grid(['vvvv', 'vvvv'])).stars, 6);
  assert.strictEqual(S.town(grid(['vv.v', 'v'])).stars, 3);
  // busy: homes next to another land (not empty, not homes)
  assert.strictEqual(S.busy(grid(['vw', 'v.', '.vv'])).stars, 1);
  // lines: full rows and columns (hills count as filled)
  const row = grid(['wwwwwwwwwww']);
  assert.strictEqual(S.lines(row).stars, 4);
  assert.strictEqual(S.lines(grid(['wwwwwwwwww.'])).stars, 0);
  // fair: each landmark, 1 star for each land next to it (hill at 2,2)
  assert.strictEqual(S.fair(grid(['', '..w', '.f.a', '..v']), 'A').stars, 4);
  assert.strictEqual(S.fair(grid(['', '..w', '.w']), 'A').stars, 1);
  // block: the biggest filled square, 2 stars a side
  assert.strictEqual(S.block(grid(['www', 'www', 'www'])).stars, 6);
  assert.strictEqual(S.block(blank()).stars, 0);
  // every goal card has a scorer, every scorer gives numbers
  D.GOALS.forEach((g) => { const r = S[g.id](blank(), 'A'); assert.ok(r.stars >= 0 && Array.isArray(r.cells), g.id); });
  assert.strictEqual(A.goalName('fair', 'B'), 'Isle Fair');
  assert.ok(A.goalText('fair', 'B').includes('isle lake'));
});

test('coins and moles: stones, landmarks closed in, card coins; empty squares next to moles', () => {
  const g = blank();
  assert.strictEqual(A.coinParts(g, 'A', 0).total, 0);
  g[A.idx(5, 1)] = 'w';   // an old stone
  [[2, 1], [1, 2], [3, 2], [2, 3]].forEach((p) => { g[A.idx(p[0], p[1])] = 'f'; });   // around the hill at 2,2
  const c = A.coinParts(g, 'A', 2);
  assert.deepStrictEqual([c.stones.length, c.marks.length, c.cards, c.total], [1, 1, 2, 4]);
  // map B: an isle lake is a landmark too
  assert.strictEqual(A.newGrid('B')[A.idx(3, 1)], 'a');
  const m = empty(); m[A.idx(0, 0)] = 'm'; m[A.idx(1, 0)] = 'm';
  assert.strictEqual(A.moleCost(m).length, 3);
  m[A.idx(0, 1)] = 'w';
  assert.strictEqual(A.moleCost(m).length, 2);
});

test('tally: 2 goals + coins - moles, by season', () => {
  const goals = { A: 'rows', B: 'ponds', C: 'market', D: 'lines' }, g = grid(['www', 'aa', '', 'mm']);
  const t0 = A.tally(g, 'A', goals, 0, 1);
  assert.deepStrictEqual(t0.goals.map((r) => r.k), ['A', 'B']);
  assert.strictEqual(t0.total, 2 + 3 + 1 - A.moleCost(g).length);
  assert.deepStrictEqual(A.tally(g, 'A', goals, 3, 0).goals.map((r) => r.k), ['D', 'A']);
  assert.strictEqual(A.rank(39), 'Sketcher');
  assert.strictEqual(A.rank(70), 'Map Maker');
  assert.deepStrictEqual(A.nextRank(50), [70, 'Map Maker']);
  assert.strictEqual(A.nextRank(100), null);
});

test('a solo game: draws checked, moles dig, seasons score, undo, the end', () => {
  const G = A.newGame({ mode: 'solo', code: 'ATL-4827', map: 'A' });
  assert.strictEqual(G.target, A.target('A', G.goals));
  assert.ok(!A.draw(G, 0, { cells: [[0, 0]], x: 0, y: 0, land: 'w' }), 'a shape not on the card is refused');
  const off = A.offer(G, 0);
  assert.ok(!A.draw(G, 0, { cells: off.cells, x: 2, y: 2, land: off.lands[0] }) || off.cells.length === 0, 'over a hill is refused');
  assert.ok(!A.draw(G, 0, { cells: off.cells, x: 0, y: 0, land: 'm' }), 'moles are not a land to draw');
  const before = G.maps[0].g, sp = A.spots(A.grid(G, 0), off.cells)[0];
  assert.ok(A.draw(G, 0, { cells: sp.cells, x: sp.x, y: sp.y, land: off.lands[0] }));
  assert.notStrictEqual(G.maps[0].g, before);
  assert.ok(A.undo(G));
  assert.strictEqual(G.maps[0].g, before);
  assert.strictEqual(G.k, 0);
  // play it out with the bot; every season gets a score
  const rnd = A.rng(3);
  let moles = 0, seasons = 0;
  for (let n = 0; n < 200 && G.phase !== 'over'; n++) {
    if (G.phase === 'card') assert.ok(A.draw(G, 0, B.choose(G, 0, rnd)));
    else if (G.phase === 'mole') { moles++; assert.ok(G.dug[0].length > 0); assert.ok(A.moleOk(G)); }
    else if (G.phase === 'season') { seasons++; assert.strictEqual(typeof G.maps[0].sc[G.si], 'number'); assert.ok(A.seasonOk(G)); }
  }
  assert.strictEqual(G.phase, 'over');
  assert.strictEqual(seasons, 4);
  assert.ok(moles >= 1);
  assert.strictEqual(A.total(G, 0), G.maps[0].sc.reduce((a, b) => a + b, 0));
  assert.ok(!A.canUndo(G));
});

test('pass the phone: each mapper draws each card, then the next card', () => {
  const G = A.newGame({ mode: 'pass', code: 'ATL-2222', map: 'B', names: ['Ana', 'Ben', 'Cy'] });
  assert.strictEqual(G.maps.length, 3);
  const first = A.card(G);
  if (G.phase === 'mole') A.moleOk(G);
  assert.strictEqual(G.phase, 'hand');
  assert.ok(A.handOk(G));
  const rnd = A.rng(9);
  for (let p = 0; p < 3; p++) {
    assert.strictEqual(G.turn, p);
    assert.ok(!A.draw(G, (p + 1) % 3, B.choose(G, p, rnd)), 'not your turn');
    assert.ok(A.draw(G, p, B.choose(G, p, rnd)));
    if (p < 2) { assert.strictEqual(G.phase, 'hand'); A.handOk(G); }
  }
  assert.ok(G.k === 1 || G.phase === 'season');
  assert.ok(first);
  // undo goes back to the last mapper's turn
  if (G.phase === 'hand' || G.phase === 'mole') { assert.ok(A.undo(G)); assert.strictEqual(G.turn, 2); }
  assert.strictEqual(A.newGame({ mode: 'pass', code: 'ATL-2222', names: ['Solo'] }).maps.length, 2, 'at least 2 mappers');
});

test('host flips; a player with the same code sees the same cards', () => {
  const H = A.newGame({ mode: 'host', code: 'ATL-3141', map: 'A' }), P = A.newGame({ mode: 'player', code: 'ATL-3141', map: 'A' });
  assert.strictEqual(H.maps.length, 0);
  assert.deepStrictEqual(H.seasons, P.seasons);
  assert.deepStrictEqual(H.goals, P.goals);
  let n = 0;
  while (H.phase !== 'over' && n++ < 100) {
    if (H.phase === 'season') A.seasonOk(H); else if (H.phase === 'mole') A.moleOk(H); else assert.ok(A.hostNext(H));
  }
  assert.strictEqual(H.phase, 'over');
  const H2 = A.newGame({ mode: 'host', code: 'ATL-3141', map: 'A' });
  A.hostNext(H2);
  assert.ok(A.undo(H2) && H2.k === 0, 'Back one');
  assert.ok(!A.draw(H2, 0, { cells: [[0, 0]], x: 0, y: 0, land: 'w' }), 'a host draws nothing');
});

test('saves: load checks the shape of a game', () => {
  const G = A.newGame({ mode: 'solo', code: 'ATL-5555', map: 'B' });
  const back = A.load(JSON.parse(JSON.stringify(G)));
  assert.ok(back && back.code === 'ATL-5555');
  assert.strictEqual(A.load(null), null);
  assert.strictEqual(A.load(Object.assign({}, G, { v: 2 })), null);
  assert.strictEqual(A.load(Object.assign({}, G, { map: 'C' })), null);
  assert.strictEqual(A.load(Object.assign({}, G, { seasons: [['hedge'], [], [], []] })), null, 'a deal that is not the code\u2019s');
  assert.strictEqual(A.load(Object.assign({}, G, { maps: [{ g: 'x', sc: [] }] })), null);
});

test('targets: one for every goal set on both maps, in a fair band', () => {
  const by = {};
  D.GOALS.forEach((g) => { (by[g.g] = by[g.g] || []).push(g.id); });
  let n = 0, lo = Infinity, hi = 0;
  ['A', 'B'].forEach((m) => by.A.forEach((a) => by.B.forEach((b) => by.C.forEach((c) => by.D.forEach((d) => {
    const t = T[m][a + '.' + b + '.' + c + '.' + d];
    assert.strictEqual(typeof t, 'number', m + ' ' + a + b + c + d);
    lo = Math.min(lo, t); hi = Math.max(hi, t); n++;
  })))));
  assert.strictEqual(n, 162);
  assert.ok(lo >= 35 && hi <= 85 && hi / lo < 2, 'no goal set 2x harder: ' + lo + '-' + hi);
});

test('casual bot: a casual player beats the target most games, a careful one nearly always', () => {
  let casual = 0, careful = 0;
  for (let i = 0; i < 24; i++) {
    const m = i % 2 ? 'B' : 'A', code = 'ATL-' + (2000 + i * 131);
    const g1 = B.play(code, m, 'casual', i + 1); if (A.total(g1, 0) >= g1.target) casual++;
    if (i < 8) { const g2 = B.play(code, m, 'careful', i + 1); if (A.total(g2, 0) >= g2.target) careful++; }
  }
  assert.ok(casual >= 12 && casual <= 23, 'casual beat ' + casual + ' of 24');
  assert.ok(careful >= 7, 'careful beat ' + careful + ' of 8');
});
