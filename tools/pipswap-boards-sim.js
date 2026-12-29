// Pip Swap boards sim (not shipped; v1.264.0, offline-apps-design/new-ideas/swap-layouts/BUILD.md). The casual bot
// (PipSwap.CASUAL: a first-time player, about 2-3 good matches a turn, many misses) plays the given levels and prints a
// win % table. --tune finds the moves m that put it nearest its band's middle (a level 80%, in 70-90; a boss 55%, in
// 40-70) and the star marks from the moves it had left (PipSwap.starMarks); --write puts m and s into levels.js.
// node tools/pipswap-boards-sim.js [seeds=200] [ids=11,18,141] [--lay] [--tune] [--write] [--json=file]
// --lay: every level with a board (lay). A boss is the same board every try; the bot's eye changes run to run.
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../games/pipswap/pipswap.js');
const args = process.argv.slice(2);
const SEEDS = +(args.find((a) => /^\d+$/.test(a)) || 200);
const IDS = (args.find((a) => /^\d+(,\d+)+$|^\d+,$/.test(a)) || '').split(',').filter(Boolean).map(Number);
const LAY = args.includes('--lay'), TUNE = args.includes('--tune'), WRITE = args.includes('--write');
const JSON_OUT = (args.find((a) => a.startsWith('--json=')) || '').slice(7);
const target = (d) => (d.boss ? 0.55 : 0.8);
const levels = E.LEVELS.filter((l) => (LAY && l.lay) || IDS.includes(l.n));
function play(d, m) {
  const dd = Object.assign({}, d, { m }), left = []; let won = 0;
  for (let s = 1; s <= SEEDS; s++) { const o = E.botRun(dd, 7777777 * d.n + s * 104729, { human: 'casual' }); if (o.won) { won++; left.push(o.left); } }
  left.sort((a, b) => a - b);
  return { rate: won / SEEDS, left };
}
const out = [];
console.log(`| Level | Id | Tier | Name | Board | Goals | Moves | Casual win % | Band | Stars at |`);
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const d of levels) {
  let m = d.m, r = play(d, m);
  if (TUNE) {
    // moves needed with a high cap, then the m nearest the target, checked by a real run
    const need = [];
    for (let s = 1; s <= SEEDS; s++) { const o = E.botRun(d, 7777777 * d.n + s * 104729, { cap: 80, human: 'casual' }); need.push(o.won ? o.used : Infinity); }
    need.sort((a, b) => a - b);
    m = Math.min(60, Math.max(6, need[Math.min(need.length - 1, Math.ceil(target(d) * need.length) - 1)]));
    if (!isFinite(m)) m = 60;
    r = play(d, m);
    for (let k = 0; k < 6 && Math.abs(r.rate - target(d)) > 0.06; k++) { m += r.rate < target(d) ? 1 : -1; if (m < 6 || m > 60) break; r = play(d, m); }
  }
  const s = E.starMarks(r.left, m);
  out.push({ n: d.n, m, s });
  const band = d.boss ? '40-70' : '70-90';
  console.log(`| ${E.label(d.n)} | ${d.n} | ${E.tierOf(d.n)} | ${d.name} | ${d.lay || '-'} | ${d.goals.map((g) => g.t + (g.n ? ' ' + g.n : '')).join(', ')} | ${m} | ${(100 * r.rate).toFixed(1)} | ${band} | ${s.join(', ')} |`);
}
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out));
if (WRITE) {
  const file = path.join(__dirname, '../games/pipswap/levels.js');
  let src = fs.readFileSync(file, 'utf8');
  for (const o of out) {
    const re = new RegExp(`(\\{ n: ${o.n}, [\\s\\S]*?m: )\\d+, s: \\[\\d+, \\d+\\]`);
    if (!re.test(src)) { console.error('not found: ' + o.n); continue; }
    src = src.replace(re, `$1${o.m}, s: [${o.s[0]}, ${o.s[1]}]`);
  }
  fs.writeFileSync(file, src);
  console.log('wrote ' + out.length + ' levels');
}
