// Sea Battle computer levels: average shots to sink a fleet, and how often a casual person wins.
// The casual person is SeaBattleBot style 'human' (it hunts after a hit, half-keeps a checkerboard,
// slips now and then). Player 1 (the person) fires first, as in the game.
//   node tools/seabattle-sim.js [games=1000] [fleet=classic] [rule=normal] [touch=0]
// Not shipped. Lean: one process, no workers.
'use strict';
var SB = require('../games/seabattle/seabattle.js');
var Bot = require('../games/seabattle/seabattle-bot.js');
var N = +(process.argv[2] || 1000), fleet = process.argv[3] || 'classic', rule = process.argv[4] || 'normal', touch = process.argv[5] === '1';

// Shots one style needs to sink a random fleet alone.
function solo(style, seed) {
  var rand = SB.rng(seed), st = SB.create({ fleet: fleet, touch: touch, rule: 'normal', seed: seed });
  SB.setFleet(st, 0, SB.random(st.cfg, rand)); SB.setFleet(st, 1, SB.random(st.cfg, rand));
  st.phase = 'battle'; st.turn = 0;
  while (st.phase === 'battle') { st.turn = 0; var q = Bot.pick(st, 0, style, rand); if (!SB.turn(st, q)) throw new Error('bad pick'); }
  return st.shots[0].length;
}
// One game, the person (player 0) against the level (player 1). Returns the winner.
function duel(level, seed) {
  var rand = SB.rng(seed ^ 0x9E3779B9), st = SB.create({ fleet: fleet, touch: touch, rule: rule, seed: seed });
  SB.setFleet(st, 0, SB.random(st.cfg, rand)); SB.setFleet(st, 1, SB.random(st.cfg, rand));
  var guard = 0;
  while (st.phase === 'battle' && guard++ < 2000) {
    var q = Bot.pick(st, st.turn, st.turn === 0 ? 'human' : level, rand);
    if (!SB.turn(st, q)) throw new Error('bad pick');
  }
  return st.winner;
}
function avg(a) { return a.reduce(function (t, x) { return t + x; }, 0) / a.length; }
console.log('Sea Battle bots: ' + N + ' games, fleet ' + fleet + ', rule ' + rule + (touch ? ', ships may touch' : ''));
console.log('| Who | Avg shots to win | Person wins |');
console.log('|---|---|---|');
['human'].concat(Bot.LEVELS).forEach(function (lv) {
  var shots = [], w = 0;
  for (var g = 0; g < N; g++) shots.push(solo(lv, 1000 + g));
  if (lv !== 'human') for (g = 0; g < N; g++) if (duel(lv, 50000 + g) === 0) w++;
  console.log('| ' + lv + ' | ' + avg(shots).toFixed(1) + ' | ' + (lv === 'human' ? '-' : Math.round(100 * w / N) + '%') + ' |');
});
