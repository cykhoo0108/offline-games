#!/usr/bin/env node
// Pip Picnic level table (v3): grid, tiles, parts, slots, the win line, and bot win % per level. Dev-only, not
// shipped. Run: node tools/pippicnic-sim.js [games] [seed]   (default 300 games a bot)
'use strict';
const P = require('../games/pippicnic/logic/picnic.js');
const G = require('../games/pippicnic/logic/grid.js');
const LEVELS = require('../games/pippicnic/data/levels.js');
const N = +(process.argv[2] || 300), SEED = +(process.argv[3] || 11);
const pct = (x) => Math.round(100 * x) + '%';
console.log('| # | World | Level | Board | Blocks | Colours | Grid | Tiles | Slots | Parts | Win line | Random | Casual | Careful |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const L of LEVELS) {
  const bad = P.check(L);
  if (bad.length) { console.log(`| ${L.id} | ${L.name} | BAD: ${bad.join('; ')} |`); process.exitCode = 1; continue; }
  const gr = G.parse(L.tray), t = gr.tiles.slice(1);
  const parts = [['rock', gr.cell.filter((v) => v === -2).length], ['?', t.filter((x) => x.mys).length], ['ice', t.filter((x) => x.ice).length],
    ['lock', t.filter((x) => x.lock).length], ['pair', t.filter((x) => x.link).length], ['extra', t.filter((x) => x.x).length]]
    .filter((p) => p[1]).map((p) => p[0] + ' ' + p[1]).join(', ') || '-';
  let s = P.start(L); for (const i of L.line) s = P.pick(s, i).state;
  const blocks = L.rows.join('').replace(/\./g, '').length;
  console.log(`| ${L.id} | ${L.world} | ${L.name} | ${L.rows[0].length}x${L.rows.length} | ${blocks} | ${Object.keys(L.pal).length} | ${gr.w}x${gr.h} | ${t.filter((x) => !x.x).length} | ${L.slots} | ${parts} | ${P.won(s) ? L.line.length + ' taps' : 'FAILS'} | ` +
    `${pct(P.winRate(L, 'random', N, SEED))} | ${pct(P.winRate(L, 'casual', N, SEED))} | ${pct(P.winRate(L, 'careful', Math.min(N, 100), SEED))} |`);
}
