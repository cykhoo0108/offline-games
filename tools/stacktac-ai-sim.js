// Cup Cover: the casual-player test bot ('human' level) as Player 1 against the computer as Player 2.
//   node tools/stacktac-ai-sim.js [games=200] [--n 3|4] [--level easy|normal|all] [--seed 1]
// Prints human win / loss / draw % and average moves. Dev only, not shipped.
'use strict';
var T = require('../games/stacktac/stacktac.js');
var AI = require('../games/stacktac/stacktac-ai.js');
var args = process.argv.slice(2), N = +(args.find(function (a) { return /^\d+$/.test(a); }) || 200);
function opt(k, d) { var i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; }
var size = +opt('n', 3), lv = opt('level', 'all'), seed = +opt('seed', 1);
function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function play(level, r) {
  var st = T.create({ n: size });
  for (var k = 0; k < 200 && !st.result; k++) {
    var m = AI.pick(st, st.turn === 1 ? 'human' : level, r);
    if (!m || !T.move(st, m.f, m.t, m.s)) throw new Error('bad move');
  }
  return st;
}
(lv === 'all' ? ['easy', 'normal'] : [lv]).forEach(function (level) {
  var r = rng(seed), w = 0, l = 0, d = 0, mv = 0, t0 = Date.now();
  for (var g = 0; g < N; g++) {
    var st = play(level, r), x = st.result ? st.result.winner : 0;
    if (x === 1) w++; else if (x === 2) l++; else d++;
    mv += st.moves.length;
  }
  console.log(size + 'x' + size + ' ' + level + ': ' + N + ' games, human ' + (100 * w / N).toFixed(1) + '% win, ' +
    (100 * l / N).toFixed(1) + '% loss, ' + (100 * d / N).toFixed(1) + '% draw, ' + (mv / N).toFixed(1) + ' moves, ' +
    ((Date.now() - t0) / N).toFixed(0) + ' ms/game');
});
