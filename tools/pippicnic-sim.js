#!/usr/bin/env node
// Pip Picnic level table (v2): exact counts, a winning tap order (big boards: found, not counted), and bot win %
// per level. Dev-only, not shipped. Run: node tools/pippicnic-sim.js [games] [seed]   (default 300 games a bot)
'use strict';
const P = require('../games/pippicnic/logic/picnic.js');
const LEVELS = require('../games/pippicnic/data/levels.js');
const N = +(process.argv[2] || 300), SEED = +(process.argv[3] || 11);
const pct = (x) => Math.round(100 * x) + '%';
console.log('| # | Level | Board | Blocks | Slots | Tiles | Cols | Win line | Random | Casual | Careful |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const L of LEVELS) {
  const bad = P.check(L);
  if (bad.length) { console.log(`| ${L.id} | ${L.name} | BAD: ${bad.join('; ')} |`); process.exitCode = 1; continue; }
  const s = P.solve(L);
  const tiles = L.cols.reduce((n, c) => n + c.length, 0);
  const blocks = L.rows.join('').replace(/\./g, '').length;
  console.log(`| ${L.id} | ${L.name} | ${L.rows[0].length}x${L.rows.length} | ${blocks} | ${L.slots} | ${tiles} | ${L.cols.length} | ${s.wins ? s.line.length + ' taps' : 'none'} | ${pct(P.winRate(L, 'random', N, SEED))} | ${pct(P.winRate(L, 'casual', N, SEED))} | ${pct(P.winRate(L, 'careful', N, SEED))} |`);
}
