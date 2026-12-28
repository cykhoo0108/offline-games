// Pip Swap Calm Swap check (v1.234.0, not shipped): the casual human-like bot plays every level and boss with no move
// limit (PipSwap.botRun calm). Each level should finish well under the cap; prints the moves a level takes (median, the
// worst seed) next to its normal move count. Run: node tools/pipswap-calm-sim.js [seeds 3] [cap 300]
const E = require('../games/pipswap/pipswap.js');
const SEEDS = +(process.argv[2] || 3), CAP = +(process.argv[3] || 300);
let stuck = 0, rows = 0, over = 0;
const out = [];
for (const def of E.LEVELS) {
  const used = [];
  for (let s = 1; s <= SEEDS; s++) {
    const o = E.botRun(def, 7777777 * def.n + s * 104729, { human: 'casual', calm: CAP, eye: s });
    used.push(o.won ? o.used : Infinity);
    if (!o.won) stuck++;
  }
  used.sort((a, b) => a - b);
  const med = used[used.length >> 1], worst = used[used.length - 1];
  if (med > def.m * 2) over++;
  rows++;
  out.push([E.label(def.n), def.n, def.boss ? 'boss' : E.tierOf(def.n), 'm ' + def.m, 'calm p50 ' + med, 'worst ' + worst].join('\t'));
}
console.log(out.join('\n'));
console.log('levels ' + rows + ', runs ' + rows * SEEDS + ', not finished in ' + CAP + ' moves: ' + stuck + ', median over 2x the normal moves: ' + over);
