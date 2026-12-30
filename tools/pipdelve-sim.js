// Pip Delve win % by bot and mode. Seeds are deal codes D-00000.. so runs repeat.
// Run: node tools/pipdelve-sim.js [games, default 500] [--slip 0.15]
//      node tools/pipdelve-sim.js --daily [days, default 365]: the Daily (Easy) and Hard Daily (Normal) deals from
//      2027-01-01 on: steps taken, search time, and each bot's win % on them (5 plays a deal).
'use strict';
const B = require('./pipdelve-bot.js');
const D = require('../games/pipdelve/logic/solve.js');
const argv = process.argv.slice(2);
const N = +(argv.find((a) => /^\d+$/.test(a)) || (argv.includes('--daily') ? 365 : 500));
const si = argv.indexOf('--slip'), slip = si >= 0 ? +argv[si + 1] : 0.15;
const SKILLS = ['beginner', 'casual', 'careful'];
if (argv.includes('--daily')) {
  for (const mode of ['easy', 'normal']) {
    const won = {}, steps = [];
    SKILLS.forEach((k) => { won[k] = 0; });
    let ms = 0, maxMs = 0;
    for (let i = 0; i < N; i++) {
      const day = new Date(2027, 0, 1 + i), t0 = Date.now();
      const code = D.dailyCode(day, mode);
      const t = Date.now() - t0;
      ms += t; maxMs = Math.max(maxMs, t);
      steps.push(D.dailyStep(day, mode));
      for (const k of SKILLS) for (let r = 0; r < 5; r++) if (B.play(code, k, mode, 7000 + i * 5 + r, { slip }).won) won[k]++;
    }
    steps.sort((a, b) => a - b);
    console.log(`${mode === 'easy' ? 'Daily     ' : 'Hard Daily'} steps median ${steps[N >> 1]} max ${steps[N - 1]}  search ms mean ${(ms / N).toFixed(0)} max ${maxMs}  ` +
      SKILLS.map((k) => `${k} ${(100 * won[k] / N / 5).toFixed(1)}%`).join('  '));
  }
} else {
  for (const mode of ['normal', 'easy']) {
    for (const skill of SKILLS) {
      let won = 0, sum = 0;
      const scores = [];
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
}
