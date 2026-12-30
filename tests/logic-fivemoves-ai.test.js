// Five Moves computer player (games/fivemoves/fivemoves-ai.js): legal moves and passes, games end, wins taken.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const F = require('../games/fivemoves/fivemoves.js');
const AI = require('../games/fivemoves/fivemoves-ai.js');

function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

test('every level plays only legal moves (or a pass when stuck), and does not change the game it reads', () => {
  const r = rng(3);
  let ended = 0;
  for (const [a, b] of [['easy', 'normal'], ['normal', 'easy'], ['human', 'normal'], ['human', 'easy']]) {
    for (let g = 0; g < 8; g++) {
      const st = F.create(Math.floor(r() * 100000));
      for (let k = 0; k < 150 && !st.result; k++) {
        const before = JSON.stringify(st), m = AI.pick(st, st.turn === 1 ? a : b, r);
        assert.strictEqual(JSON.stringify(st), before, 'pick leaves the state alone');
        if (m.pass) assert.ok(!F.canMove(st), 'pass only when stuck');
        else assert.ok(F.legal(st).some((x) => x.slot === m.slot && x.f === m.f && x.t === m.t), 'legal move');
        assert.ok(AI.apply(st, m));
      }
      if (st.result) ended++;
    }
  }
  assert.ok(ended >= 28, ended + ' of 32 games ended in 150 moves');
});

test('a finished game gives no move', () => {
  const st = F.create(1);
  F.resign(st, 1);
  assert.strictEqual(AI.pick(st, 'normal'), null);
});

test('takes the leader when it can, every level', () => {
  // Find a position from random play where the mover can take the other leader.
  const r = rng(11);
  let found = 0;
  for (let g = 0; g < 200 && found < 10; g++) {
    const st = F.create(g);
    for (let k = 0; k < 60 && !st.result; k++) {
      const win = F.legal(st).find((m) => F.isMaster(st.board[m.t]));
      if (win) {
        for (const lv of ['easy', 'normal']) {
          const m = AI.pick(st, lv, r), c = F.replay(st.seed, F.record(st));
          AI.apply(c, m);
          assert.ok(c.result && c.result.winner === st.turn, lv + ' wins at once');
        }
        found++;
        break;
      }
      const ms = F.legal(st);
      if (!ms.length) { F.pass(st, 0); continue; }
      const m = ms[Math.floor(r() * ms.length)];
      F.move(st, m.slot, m.f, m.t);
    }
  }
  assert.ok(found >= 5, 'found ' + found + ' positions');
});

test('a Normal move takes under 300 ms', () => {
  const st = F.create(4242), t0 = Date.now();
  AI.pick(st, 'normal', rng(1));
  assert.ok(Date.now() - t0 < 300, (Date.now() - t0) + ' ms');
});
