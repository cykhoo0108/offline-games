// Pip Delve win % by bot and mode. Seeds are deal codes D-00000.. so runs repeat.
// Run: node tools/pipdelve-sim.js [games, default 500] [--slip 0.15]
'use strict';
const B = require('./pipdelve-bot.js');
const argv = process.argv.slice(2);
const N = +(argv.find((a) => /^\d+$/.test(a)) || 500);
const si = argv.indexOf('--slip'), slip = si >= 0 ? +argv[si + 1] : 0.15;
for (const mode of ['normal', 'easy']) {
  for (const skill of ['beginner', 'casual', 'careful']) {
    let won = 0, sum = 0, scores = [];
    for (let i = 0; i < N; i++) {
      const code = 'D-' + String((i * 7919) % 100000).padStart(5, '0');
      const r = B.play(code, skill, mode, 1000 + i, { slip });
      if (r.won) won++;
      sum += r.score; scores.push(r.score);
    }
    scores.sort((a, b) => a - b);
    console.log(`${mode.padEnd(6)} ${skill.padEnd(8)} win ${(100 * won / N).toFixed(1).padStart(5)}%  mean score ${(sum / N).toFixed(1).padStart(6)}  median ${scores[N >> 1]}`);
  }
}
