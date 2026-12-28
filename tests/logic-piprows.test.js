// Pip Rows rules and bots (games/piprows/piprows.js, piprows-bot.js).
const test = require('node:test');
const assert = require('node:assert');
const R = require('../games/piprows/piprows.js');
const B = require('../games/piprows/piprows-bot.js');
const Sim = require('../tools/piprows-sim.js');

function game(n) {
  const ps = [];
  for (let i = 0; i < (n || 2); i++) ps.push({ name: 'P' + i });
  return R.newGame('R-00042', ps);
}
// Force the dice of the current turn.
function turnWith(G, dice) {
  R.startTurn(G);
  const T = G.turn;
  T.dice = dice.slice(); T.w = dice[0] + dice[1];
  T.white = G.players.map((p, i) => (R.whiteRows(G, i).length ? -1 : null));
  return T;
}

test('rows: numbers run 2-12 (Berry, Sun) and 12-2 (Leaf, Sky)', () => {
  assert.deepStrictEqual([0, 1, 2, 3].map((r) => R.value(r, 0)), [2, 2, 12, 12]);
  assert.deepStrictEqual([0, 1, 2, 3].map((r) => R.value(r, 10)), [12, 12, 2, 2]);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) assert.strictEqual(R.index(r, R.value(r, i)), i);
});

test('points: n crosses = n(n+1)/2; misses cost 5', () => {
  assert.deepStrictEqual([1, 2, 3, 4, 5, 12].map(R.points), [1, 3, 6, 10, 15, 78]);
  const G = game();
  const p = G.players[0];
  p.x[0] = [0, 1, 2]; p.x[2] = [0, 1, 2, 3, 4, 5, 10]; p.lk[2] = 1; p.miss = 2;
  assert.strictEqual(R.score(p), 6 + 36 - 10);
});

test('codes: parse, format, daily is stable and seeds give the same dice', () => {
  assert.deepStrictEqual(R.parseCode('r-123'), { seed: 123, code: 'R-00123' });
  assert.strictEqual(R.parseCode('12345').code, 'R-12345');
  assert.strictEqual(R.parseCode('X-1'), null);
  assert.strictEqual(R.parseCode('R-123456'), null);
  const d = new Date(2026, 11, 28);
  assert.strictEqual(R.dailyCode(d), R.dailyCode(new Date(2026, 11, 28, 23)));
  assert.notStrictEqual(R.dailyCode(d), R.dailyCode(new Date(2026, 11, 29)));
  assert.deepStrictEqual(R.roll(42, 3), R.roll(42, 3));
  assert.notDeepStrictEqual(R.roll(42, 3), R.roll(42, 4));
  for (let n = 0; n < 50; n++) R.roll(7, n).forEach((v) => assert.ok(v >= 1 && v <= 6));
});

test('left to right: boxes jumped are gone; the last box needs 5 crosses', () => {
  const G = game(), p = G.players[0];
  p.x[0] = [4];   // Berry 6
  assert.ok(!R.canCross(p, 0, 5, G.locked));
  assert.ok(!R.canCross(p, 0, 6, G.locked));
  assert.ok(R.canCross(p, 0, 7, G.locked));
  assert.ok(!R.canCross(p, 0, 12, G.locked), 'lock needs 5 crosses');
  p.x[0] = [0, 1, 2, 3, 4];
  assert.ok(R.canCross(p, 0, 12, G.locked));
  assert.ok(R.canCross(p, 2, 3, G.locked));
  assert.ok(!R.canCross(p, 2, 2, G.locked), 'Leaf 2 needs 5 crosses too');
  assert.ok(!R.canCross(p, 0, 12, [1, 0, 0, 0]), 'a locked row is closed');
});

test('step 1: anyone may cross the white sum in one row; order goes round, roller last', () => {
  const G = game(3);
  turnWith(G, [3, 5, 1, 1, 1, 1]);
  assert.deepStrictEqual(R.whiteOrder(G), [1, 2, 0]);
  assert.deepStrictEqual(R.whiteRows(G, 1), [0, 1, 2, 3]);
  assert.ok(R.markWhite(G, 1, 1));
  assert.ok(!R.markWhite(G, 1, 2), 'one answer each');
  assert.ok(R.markWhite(G, 2, null));
  assert.ok(!R.closeWhite(G), 'the roller has not answered');
  assert.ok(R.markWhite(G, 0, 2));
  assert.ok(R.closeWhite(G));
  assert.deepStrictEqual(G.players[1].x[1], [6]);
  assert.deepStrictEqual(G.players[0].x[2], [4]);
  assert.strictEqual(G.turn.step, 'colour');
});

test('step 2: only white + colour in that colour row, right of step 1', () => {
  const G = game(2);
  turnWith(G, [2, 6, 4, 1, 3, 5]);   // white 8; berry 6/10, sun 3/7, leaf 5/9, sky 7/11
  R.markWhite(G, 1, null); R.markWhite(G, 0, 1);   // roller: Sun 8
  R.closeWhite(G);
  const picks = R.colourPicks(G).map((q) => R.ROWS[q.r].k + q.v);
  assert.deepStrictEqual(picks, ['berry6', 'berry10', 'leaf9', 'leaf5', 'sky11', 'sky7'], 'Sun 3 and 7 are left of the 8');
  assert.ok(!R.markColour(G, { r: 1, v: 7 }));
  assert.ok(R.markColour(G, { r: 3, v: 11 }));
  assert.ok(R.endTurn(G));
  assert.strictEqual(G.players[0].miss, 0);
  assert.strictEqual(G.a, 1);
  assert.strictEqual(G.n, 1);
});

test('miss: the roller who crosses nothing takes a miss; others never do', () => {
  const G = game(2);
  turnWith(G, [1, 1, 1, 1, 1, 1]);
  R.markWhite(G, 0, null); R.markWhite(G, 1, null); R.closeWhite(G);
  R.markColour(G, null);
  R.endTurn(G);
  assert.strictEqual(G.players[0].miss, 1);
  assert.strictEqual(G.players[1].miss, 0);
  assert.ok(G.turn.miss);
});

test('a turn saved as JSON mid-step goes on the same (no undefined lost)', () => {
  const G = game(2);
  turnWith(G, [3, 4, 1, 1, 1, 1]);
  R.markWhite(G, 1, 0);
  const H = JSON.parse(JSON.stringify(G));
  assert.deepStrictEqual(R.whiteWaiting(H), [0]);
  R.markWhite(H, 0, null); R.closeWhite(H);
  const K = JSON.parse(JSON.stringify(H));
  assert.strictEqual(K.turn.step, 'colour');
  assert.ok(R.markColour(K, null) || K.turn.colour === null);
});

test('no valid box: step 1 answers itself, step 2 with no picks is closed', () => {
  const G = game(2), p = G.players[0];
  for (let r = 0; r < 4; r++) p.x[r] = [9];   // 11/3 crossed: only 12 / 2 left, and no lock yet
  turnWith(G, [3, 4, 1, 1, 1, 1]);
  assert.deepStrictEqual(R.whiteRows(G, 0), []);
  R.startTurn(G);
  assert.strictEqual(G.turn.white[0], null);
});

test('lock: the last box adds a cross, locks the row for all, and the die leaves', () => {
  const G = game(2), p = G.players[0];
  p.x[0] = [0, 1, 2, 3, 4];
  turnWith(G, [6, 6, 1, 1, 1, 1]);
  R.markWhite(G, 1, null); R.markWhite(G, 0, 0);
  R.closeWhite(G);
  assert.strictEqual(p.lk[0], 1);
  assert.deepStrictEqual(G.locked, [1, 0, 0, 0]);
  assert.strictEqual(R.crosses(p, 0), 7);
  assert.ok(R.colourPicks(G).every((q) => q.r !== 0), 'no Berry in step 2');
});

test('two sheets may lock the same row on one white roll', () => {
  const G = game(2);
  G.players[0].x[1] = [0, 1, 2, 3, 4]; G.players[1].x[1] = [1, 2, 3, 4, 5];
  turnWith(G, [6, 6, 1, 1, 1, 1]);
  R.markWhite(G, 1, 1); R.markWhite(G, 0, 1);
  R.closeWhite(G);
  assert.deepStrictEqual([G.players[0].lk[1], G.players[1].lk[1]], [1, 1]);
});

test('end: 2 locked rows, or 4 misses on a sheet', () => {
  const G = game(2);
  G.locked = [1, 0, 0, 0];
  assert.strictEqual(R.endReason(G), '');
  G.locked = [1, 0, 0, 1];
  assert.strictEqual(R.endReason(G), 'locks');
  const H = game(2);
  H.players[1].miss = 3;
  turnWith(H, [1, 1, 1, 1, 1, 1]);
  H.a = 1; H.turn.a = 1;
  R.markWhite(H, 0, null); R.markWhite(H, 1, null); R.closeWhite(H); R.markColour(H, null); R.endTurn(H);
  assert.strictEqual(R.endReason(H), 'misses');
  assert.ok(H.over);
});

test('ranking: top score wins; a tie on points and misses shares first place', () => {
  const G = game(3);
  G.players[0].x[0] = [0, 1]; G.players[1].x[1] = [0, 1]; G.players[2].x[2] = [0];
  assert.deepStrictEqual(R.winners(G), [0, 1]);
  G.players[1].miss = 1;
  assert.deepStrictEqual(R.winners(G), [0]);
});

test('valid: a good save reads back, a broken one does not', () => {
  const G = game(2);
  assert.ok(R.valid(R.clone(G)));
  const bad = R.clone(G); bad.players[0].x[0] = [3, 2];
  assert.ok(!R.valid(bad));
  assert.ok(!R.valid(null));
  assert.ok(!R.valid({ v: 2 }));
});

test('bots: every turn is legal and games end; same code, same game', () => {
  for (const sk of ['easy', 'fair', 'sharp', 'casual']) {
    for (let s = 0; s < 20; s++) {
      const G = Sim.play(s, [sk, 'casual', 'fair']);
      assert.ok(G.over, sk + ' game ' + s + ' ended');
      assert.ok(R.valid(G));
      assert.ok(G.n < 120);
    }
  }
  assert.deepStrictEqual(Sim.play(5, ['sharp', 'easy']), Sim.play(5, ['sharp', 'easy']));
});

test('bots: a roller with a fitting colour box avoids a miss', () => {
  const G = game(2); G.players[0].bot = 'fair';
  turnWith(G, [1, 1, 6, 1, 1, 1]);   // white 2; Berry 1+6 = 7
  B.autoTurn(G, (i) => 'fair', (i) => R.rng(1, 1, i));
  assert.strictEqual(G.players[0].miss, 0);
});

test('levels: Easy loses to a casual player about 3 in 4; Sharp beats Fair', () => {
  const N = 150;
  function pct(a, b) {
    let w = 0;
    for (let s = 0; s < N; s++) {
      for (const flip of [false, true]) {
        const seats = flip ? [b, a] : [a, b];
        const G = Sim.play(s * 7 + 1, seats), win = R.winners(G);
        if (win.indexOf(flip ? 1 : 0) >= 0) w += 1 / win.length;
      }
    }
    return w / (2 * N);
  }
  const easy = pct('easy', 'casual');
  assert.ok(easy > 0.15 && easy < 0.35, 'Easy wins ' + (easy * 100).toFixed(1) + '% vs casual');
  const sharp = pct('sharp', 'fair');
  assert.ok(sharp > 0.55, 'Sharp wins ' + (sharp * 100).toFixed(1) + '% vs Fair');
});
