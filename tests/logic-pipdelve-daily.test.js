// Pip Delve daily deals (games/pipdelve/logic/solve.js): the solver, and every Daily (Easy) and Hard Daily (Normal)
// deal of 2027 can be won. Run: node --test tests/logic-pipdelve-daily.test.js
// The steps come from tests/pipdelve-daily-steps.json (node tools/pipdelve-daily-steps.js writes it).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/pipdelve/logic/solve.js');
const STEPS = require('./pipdelve-daily-steps.json');

const day = (i) => new Date(2027, 0, 1 + i);

test('the solver: a win comes with its moves, and they replay to a win', () => {
  const r = D.solve('D-00001', 'easy', 50000);
  assert.ok(r.won, 'D-00001 Easy can be won');
  const s = D.replay('D-00001', 'easy', r.moves);
  assert.ok(s.over && s.won && s.moves.length === r.moves.length);
  assert.equal(D.solve('X', 'easy'), null);
});

test('the solver proves a loss: a deal of only big monsters cannot be won', () => {
  // A hand-made deal: Aces, Kings, Queens and Jacks (100 harm) and one Weapon 2 against 20 health.
  const real = D.newGame;
  D.newGame = function () { const s = real('D-00001'); s.room = [14, 62, 13, 61]; s.deck = [12, 60, 34, 11, 59]; return s; };
  try {
    const r = D.solve('D-00001', 'normal', 100000);
    assert.ok(!r.won && r.full, 'the whole tree was searched');
  } finally { D.newGame = real; }
});

test('every Daily and Hard Daily of 2027 (365 dates) can be won: its solve replays to a win', () => {
  assert.equal(STEPS.days, 365);
  for (const mode of ['easy', 'normal']) {
    for (let i = 0; i < 365; i++) {
      const n = STEPS[mode][i];
      assert.ok(n < D.DAILY.steps, `${mode} ${i}: found within the step cap`);
      const code = D.dailyHash(day(i), n), r = D.solve(code, mode, D.DAILY[mode]);
      assert.ok(r.won, `${mode} day ${i} ${code} (step ${n}) is won`);
      assert.ok(D.replay(code, mode, r.moves).won, `${mode} day ${i}: the moves replay to a win`);
    }
  }
});

test('D.dailyCode takes the first winnable step (a few dates, step by step), same all day, Easy and Hard apart', () => {
  for (const i of [0, 45, 180, 364]) {
    for (const mode of ['easy', 'normal']) {
      assert.equal(D.dailyStep(day(i), mode), STEPS[mode][i], `${mode} day ${i}: tests/pipdelve-daily-steps.json is current`);
      assert.equal(D.dailyCode(day(i), mode), D.dailyHash(day(i), STEPS[mode][i]));
    }
  }
  const late = new Date(2027, 0, 1, 23, 59);
  assert.equal(D.dailyCode(late, 'easy'), D.dailyCode(day(0), 'easy'));
  assert.equal(D.dailyCode(day(0)), D.dailyCode(day(0), 'easy'), 'no mode is the Easy Daily');
  // Step-by-step, as the page runs it: dailyTry until a win.
  let n = 0;
  while (!D.dailyTry(day(45), 'normal', n).won) n++;
  assert.equal(D.dailyHash(day(45), n), D.dailyCode(day(45), 'normal'));
});
