// Bug Path Pantry Raid sim (v1.235.0, offline-apps-design/linked-games/phase7-2/pantry/NOTES.md). Not shipped.
// The casual bot (tools/bugpath-sim.js with CASUAL=1: a square from the 6 best, acts every 3 s, forgets 1 upgrade in 5)
// plays the endless pantry map, one run a seed (each seed its own waves), until it loses. Reports the waves held.
//   node tools/bugpath-pantry-sim.js [runs=200] [trees=empty,max] [from=1]
// Trees: empty | half | full (rows 1-3, Common 1-4) | max (every row: the full tree a player can own).
// HPK=1.06 HPFROM=10 B0=36 B1=9 MHP=1.1 override the wave maker's numbers (tuning).
'use strict';
process.env.CASUAL = '1';
const BP = require('../games/bugpath/bugpath.js');
const sim = require('./bugpath-sim.js');

const P = BP.PANTRY, M = BP.MAPS[BP.PANTRY_MAP];
if (process.env.HPK) P.hpK = +process.env.HPK;
if (process.env.HPFROM) P.hpFrom = +process.env.HPFROM;
if (process.env.B0) P.budget[0] = +process.env.B0;
if (process.env.B1) P.budget[1] = +process.env.B1;
if (process.env.MHP) M.hp = +process.env.MHP;

function q(a, p) { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; }
function runSet(n, tree, from) {
  const held = [], mins = []; let capped = 0;
  for (let i = 0; i < n; i++) {
    const r = sim.run('smart', from + i, BP.PANTRY_MAP, tree);
    if (r.time > 5000) capped++;
    held.push(Math.max(0, r.wave - 1)); mins.push(r.time / 60);
  }
  return { tree, n, median: q(held, 0.5), p10: q(held, 0.1), p90: q(held, 0.9), min: Math.min(...held), max: Math.max(...held),
    avg: held.reduce((a, b) => a + b, 0) / n, minutes: mins.reduce((a, b) => a + b, 0) / n, capped };
}
module.exports = { runSet };

if (require.main === module) {
  const n = +(process.argv[2] || 200), trees = (process.argv[3] || 'empty,max').split(','), from = +(process.argv[4] || 1);
  console.log(`Pantry Raid, casual bot, ${n} runs a tree (seeds ${from}-${from + n - 1}); hpK ${P.hpK} from ${P.hpFrom}, budget ${P.budget}, map hp ${M.hp}`);
  console.log('tree    median  p10  p90  min  max   avg  play min  capped');
  for (const t of trees) {
    const r = runSet(n, t, from);
    console.log(t.padEnd(7), String(r.median).padStart(6), String(r.p10).padStart(4), String(r.p90).padStart(4), String(r.min).padStart(4), String(r.max).padStart(4),
      r.avg.toFixed(1).padStart(5), r.minutes.toFixed(1).padStart(9), String(r.capped).padStart(7));
  }
}
