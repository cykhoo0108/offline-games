// Sea Battle vs computer (v1.256.0): the config, the bot's fairness and its three levels.
// Run: node --test tests/logic-seabattle-bot.test.js
const test = require('node:test');
const assert = require('node:assert');
const SB = require('../games/seabattle/seabattle.js');
const Bot = require('../games/seabattle/seabattle-bot.js');

function game(o, seed) {
  const rand = SB.rng(seed), st = SB.create(Object.assign({ seed }, o));
  SB.setFleet(st, 0, SB.random(st.cfg, rand));
  SB.setFleet(st, 1, SB.random(st.cfg, rand));
  return st;
}
function solo(level, fleet, seed) {
  const st = game({ fleet }, seed), rand = SB.rng(seed + 7);
  while (st.phase === 'battle') { st.turn = 0; assert.ok(SB.turn(st, Bot.pick(st, 0, level, rand))); }
  return st.shots[0].length;
}

test('config: cpu is one of easy, fair, sharp; Classic and 5 x 5 only; left out for two players', () => {
  assert.deepStrictEqual(SB.CPU, ['easy', 'fair', 'sharp']);
  assert.equal(SB.config({ cpu: 'fair' }).cpu, 'fair');
  assert.equal(SB.config({ fleet: 'tiny', cpu: 'sharp' }).cpu, 'sharp');
  assert.equal('cpu' in SB.config({}), false);
  assert.equal('cpu' in SB.config({ cpu: 'nope' }), false);
  assert.equal('cpu' in SB.config({ mode: 'special', cpu: 'easy' }), false);
});

test('save round trip keeps the level; an old save without it stays two players', () => {
  const st = game({ cpu: 'sharp' }, 5);
  SB.fire(st, 0);
  const back = SB.restore(JSON.parse(JSON.stringify(st)));
  assert.equal(back.cfg.cpu, 'sharp');
  assert.deepStrictEqual(back.shots, st.shots);
  const old = JSON.parse(JSON.stringify(game({}, 6)));
  assert.equal(SB.restore(old).cfg.cpu, undefined);
});

test('fair play: the pick depends only on what the computer has seen, never on hidden ships', () => {
  for (const level of Bot.LEVELS) {
    for (let seed = 1; seed <= 40; seed++) {
      // Two games with the same shots and results so far but different hidden layouts elsewhere:
      // take a game, play a few turns, then move one untouched ship where nothing was fired at.
      const st = game({}, seed), rand = SB.rng(seed);
      for (let k = 0; k < 12 && st.phase === 'battle'; k++) { st.turn = 1; SB.turn(st, Bot.pick(st, 1, level, rand)); }
      if (st.phase !== 'battle') continue;
      st.turn = 1;
      const fired = new Set(st.shots[1]);
      const keep = st.fleets[0].filter((s) => SB.cells(s, 10).some((i) => fired.has(i)));
      const moved = st.fleets[0].filter((s) => !keep.includes(s));
      if (!moved.length) continue;
      // Re-place the untouched ships anywhere legal that avoids every fired square.
      let alt = null;
      for (let t = 0; t < 400 && !alt; t++) {
        const f = SB.random(st.cfg, SB.rng(seed * 1000 + t));
        const mine = f.filter((s) => moved.some((m) => m.id === s.id));
        const all = keep.concat(mine);
        if (SB.validFleet(all, st.cfg) && mine.every((s) => SB.cells(s, 10).every((i) => !fired.has(i)))) alt = all;
      }
      if (!alt) continue;
      const st2 = JSON.parse(JSON.stringify(st));
      st2.fleets[0] = SB.order(alt, st.cfg);
      const a = Bot.pick(st, 1, level, SB.rng(99)), b = Bot.pick(st2, 1, level, SB.rng(99));
      assert.deepStrictEqual(a, b, level + ' seed ' + seed);
    }
  }
});

test('every level plays whole games legally: each fleet, each turn rule, ships may touch', () => {
  for (const level of Bot.LEVELS) {
    for (const o of [{}, { fleet: 'small' }, { fleet: 'tiny' }, { rule: 'salvo' }, { rule: 'again' }, { rule: 'pity' }, { touch: true }]) {
      for (let seed = 1; seed <= 15; seed++) {
        const st = game(Object.assign({ cpu: level }, o), seed), rand = SB.rng(seed);
        let guard = 0;
        while (st.phase === 'battle' && guard++ < 500) {
          const q = Bot.pick(st, st.turn, st.turn === 1 ? level : 'human', rand);
          assert.equal(q.length, SB.perTurn(st));
          assert.ok(q.every((x) => x.w === 'shot' && !st.shots[st.turn].includes(x.at)));
          assert.equal(new Set(q.map((x) => x.at)).size, q.length);
          assert.ok(SB.turn(st, q), level + ' ' + JSON.stringify(o));
        }
        assert.equal(st.phase, 'over');
      }
    }
  }
});

test('levels: Easy needs the most shots, Sharp the fewest, and Sharp is no perfect solver', () => {
  const avg = {};
  for (const level of Bot.LEVELS) {
    let t = 0;
    for (let s = 0; s < 150; s++) t += solo(level, 'classic', 300 + s);
    avg[level] = t / 150;
  }
  assert.ok(avg.easy > avg.fair + 5, JSON.stringify(avg));
  assert.ok(avg.fair > avg.sharp + 4, JSON.stringify(avg));
  assert.ok(avg.sharp > 42 && avg.easy < 80, JSON.stringify(avg));   // a near-perfect bot takes about 40-42
});

test('hunt: after one hit Fair and Sharp shoot next to it most of the time', () => {
  for (const level of ['fair', 'sharp']) {
    let near = 0, n = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const st = game({}, seed), ship = st.fleets[1][0], at = SB.cells(ship, 10)[1];
      SB.fire(st, at);   // player 1 (index 0) hits
      st.turn = 0;
      const q = Bot.pick(st, 0, level, SB.rng(seed))[0].at;
      n++;
      if (Math.abs(q - at) === 10 || (Math.abs(q - at) === 1 && Math.floor(q / 10) === Math.floor(at / 10))) near++;
    }
    assert.ok(near / n > 0.7, level + ' ' + near + '/' + n);
  }
});

test('think delay: a short pause in each level\u2019s range', () => {
  for (const level of Bot.LEVELS) {
    for (let k = 0; k < 50; k++) {
      const t = Bot.think(level, Math.random);
      assert.ok(t >= Bot.THINK[level][0] && t <= Bot.THINK[level][1]);
    }
  }
});
