#!/usr/bin/env node
// Pip Picnic level table (v2): exact counts, winning tap orders, and bot win % per level. Dev-only, not shipped.
// Run: node tools/pippicnic-sim.js [games] [seed]   (default 1000 games a bot)
'use strict';
const P = require('../games/pippicnic/logic/picnic.js');
const LEVELS = require('../games/pippicnic/data/levels.js');
const N = +(process.argv[2] || 1000), SEED = +(process.argv[3] || 11);
const pct = (x) => Math.round(100 * x) + '%';
console.log('| # | Level | Slots | Tiles | Cols | Winning orders | Random | Casual | Careful |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const L of LEVELS) {
  const bad = P.check(L);
  if (bad.length) { console.log(`| ${L.id} | ${L.name} | BAD: ${bad.join('; ')} |`); process.exitCode = 1; continue; }
  const s = P.solve(L);
  const tiles = L.cols.reduce((n, c) => n + c.length, 0);
  console.log(`| ${L.id} | ${L.name} | ${L.slots} | ${tiles} | ${L.cols.length} | ${s.wins} | ${pct(P.winRate(L, 'random', N, SEED))} | ${pct(P.winRate(L, 'casual', N, SEED))} | ${pct(P.winRate(L, 'careful', N, SEED))} |`);
}
