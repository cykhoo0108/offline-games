// Five Moves: the casual-player test bot ('human' level) as Player 1 against the computer as Player 2.
//   node tools/fivemoves-ai-sim.js [games=200] [--level easy|normal|all] [--seed 1]
// A random deal each game (so either side may start); 150 moves with no winner is a draw. Prints human win / loss / draw % and average moves. Dev only, not shipped.
'use strict';
var T = require('../games/fivemoves/fivemoves.js');
var AI = require('../games/fivemoves/fivemoves-ai.js');
var args = process.argv.slice(2), N = +(args.find(function (a) { return /^\d+$/.test(a); }) || 200);
function opt(k, d) { var i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; }
var lv = opt('level', 'all'), seed = +opt('seed', 1);
function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function play(level, r, g) {
  var st = T.create(Math.floor(r() * 100000));
  for (var k = 0; k < 150 && !st.result; k++) {
    var m = AI.pick(st, st.turn === 1 ? 'human' : level, r);
    if (!m || !AI.apply(st, m)) throw new Error('bad move');
  }
  return st;
}
(lv === 'all' ? ['easy', 'normal'] : [lv]).forEach(function (level) {
  var r = rng(seed), w = 0, l = 0, d = 0, mv = 0, t0 = Date.now();
  for (var g = 0; g < N; g++) {
    var st = play(level, r, g), x = st.result ? st.result.winner : 0;
    if (x === 1) w++; else if (x === 2) l++; else d++;
    mv += st.moves.length;
  }
  console.log(level + ': ' + N + ' games, human ' + (100 * w / N).toFixed(1) + '% win, ' +
    (100 * l / N).toFixed(1) + '% loss, ' + (100 * d / N).toFixed(1) + '% draw, ' + (mv / N).toFixed(1) + ' moves, ' +
    ((Date.now() - t0) / N).toFixed(0) + ' ms/game');
});
