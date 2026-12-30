// Map Rivals: the human-like bot (Player 1) against the computer (Player 2). Dev-only, not shipped.
// Run: node tools/kingdoms-ai-sim.js [games=200] [--level easy|normal] [--size small|medium] [--limit 30] [--seed 1]
// Prints the human-like bot's wins, losses and draws, how games ended and the average turns.
// Single process, at most 500 games a run (the build machine is shared).
const K = require('../games/kingdoms/kingdoms.js');
const AI = require('../games/kingdoms/kingdoms-ai.js');
const H = require('./kingdoms-human-bot.js');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const games = Math.min(500, +(args.find((a) => /^\d+$/.test(a)) || 200));
const level = opt('level', 'easy'), size = opt('size', 'small'), limit = +opt('limit', 30), seed0 = +opt('seed', 1);

function play(seed) {
  const st = K.create({ size, limit }, seed);
  const rnd = K.mulberry32(seed * 7919 + 13), ctx = [{}, {}];
  let guard = 0;
  while (st.phase === 'play' && guard++ < 400) {
    if (st.turn === 0) H.playTurn(st, rnd, ctx[0]);
    else AI.playTurn(st, level, rnd, ctx[1]);
  }
  return st;
}
const t0 = Date.now(), res = { w: 0, l: 0, d: 0, turns: 0, why: {} };
for (let g = 0; g < games; g++) {
  const st = play(seed0 + g * 101);
  if (st.winner === 0) res.w++; else if (st.winner === 1) res.l++; else res.d++;
  res.turns += st.round;
  const k = (st.winner === 0 ? 'win ' : st.winner === 1 ? 'loss ' : 'draw ') + st.reason;
  res.why[k] = (res.why[k] || 0) + 1;
}
const pc = (x) => (100 * x / games).toFixed(1) + '%';
console.log(`level ${level}, ${size}, limit ${limit}, ${games} games: human-like bot wins ${res.w} (${pc(res.w)}), losses ${res.l} (${pc(res.l)}), draws ${res.d} (${pc(res.d)}), avg turns ${(res.turns / games).toFixed(1)}`);
console.log('  ends: ' + Object.entries(res.why).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ') + `  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
