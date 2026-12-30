// Cup Cover computer player (games/stacktac/stacktac-ai.js): legal moves, games end, wins taken, rows blocked.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const T = require('../games/stacktac/stacktac.js');
const AI = require('../games/stacktac/stacktac-ai.js');

function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const legal = (st, m) => T.allMoves(st).some((x) => x.f === m.f && x.t === m.t && x.s === m.s);

for (const n of [3, 4]) {
  test(n + 'x' + n + ': every level plays only legal moves and every game ends', () => {
    const r = rng(n * 11);
    for (const [a, b] of [['easy', 'normal'], ['normal', 'easy'], ['human', 'normal'], ['easy', 'easy']]) {
      for (let g = 0; g < (n === 3 ? 6 : 2); g++) {
        const st = T.create({ n });
        let k = 0;
        while (!st.result) {
          assert.ok(++k < 300, 'game ends');
          const m = AI.pick(st, st.turn === 1 ? a : b, r);
          assert.ok(m && legal(st, m), 'legal move');
          T.move(st, m.f, m.t, m.s);
        }
      }
    }
  });
}

test('a finished game gives no move', () => {
  const st = T.replay([[-1, 0, 0], [-1, 3, 0], [-1, 1, 0], [-1, 4, 0], [-1, 2, 1]]);
  assert.ok(st.result);
  assert.strictEqual(AI.pick(st, 'normal'), null);
});

test('takes a win at once, every level', () => {
  // Player 1 has 0 and 1; square 2 wins. Player 2 to move first is not the case: make it Player 1's turn.
  const st = T.replay([[-1, 0, 1], [-1, 4, 0], [-1, 1, 1], [-1, 8, 0]]);
  assert.strictEqual(st.turn, 1);
  for (const lv of ['easy', 'normal']) {
    for (let i = 0; i < 20; i++) {
      const m = AI.pick(JSON.parse(JSON.stringify(st)), lv, rng(i + 1));
      const c = JSON.parse(JSON.stringify(st));
      T.move(c, m.f, m.t, m.s);
      assert.strictEqual(c.result && c.result.winner, 1, lv + ' wins');
    }
  }
});

test('Normal blocks a row almost always; Easy sometimes leaves it', () => {
  // Player 1 has small cups on 0 and 1 (row 0-1-2 open); Player 2 to move.
  const st = T.replay([[-1, 0, 0], [-1, 4, 2], [-1, 1, 0]]);
  assert.strictEqual(st.turn, 2);
  const blocked = (lv, seed) => {
    const c = JSON.parse(JSON.stringify(st)), m = AI.pick(c, lv, rng(seed));
    T.move(c, m.f, m.t, m.s);
    if (c.result) return c.result.winner === 2;
    return !T.allMoves(c).some((x) => { const d = JSON.parse(JSON.stringify(c)); T.move(d, x.f, x.t, x.s); return d.result && d.result.winner === 1; });
  };
  let nb = 0, eb = 0;
  for (let i = 0; i < 40; i++) { if (blocked('normal', i + 1)) nb++; if (blocked('easy', i + 1)) eb++; }
  assert.ok(nb >= 30, 'normal blocks ' + nb + '/40');
  assert.ok(eb < 40, 'easy misses some ' + eb + '/40');
});

test('a 4 x 4 move takes under 300 ms', () => {
  const st = T.create({ n: 4 }), r = rng(5);
  for (let i = 0; i < 6; i++) { const m = AI.pick(st, 'normal', r); T.move(st, m.f, m.t, m.s); }
  const t0 = Date.now();
  AI.pick(st, 'normal', r);
  assert.ok(Date.now() - t0 < 300, (Date.now() - t0) + ' ms');
});
