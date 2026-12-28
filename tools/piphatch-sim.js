// Pip Hatchery balance (not shipped). Seeded solo games with the casual and careful bots on both maps and the
// starter deal; solo targets = the casual bot's 25th percentile; a pass-the-phone seat check (2-4 casual bots).
// Run: node tools/piphatch-sim.js [games=200] [--write] [--seats]
'use strict';
const fs = require('fs');
const path = require('path');
const H = require('../games/piphatchery/piphatchery.js');
const B = require('./piphatch-bot.js');

const args = process.argv.slice(2);
const N = +(args.find((a) => /^\d+$/.test(a)) || 200);
const pct = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
function run(map, skill, starter, salt) {
  const rnd = H.rng(7, salt, skill === 'casual' ? 1 : 2), out = [], parts = {};
  for (let i = 0; i < N; i++) {
    const code = 'HATCH-' + (1000 + ((i * 7919 + salt * 31) % 9000));
    const r = B.playSolo(code, map, skill, rnd, starter);
    out.push(r.score.total);
    r.score.parts.forEach((p) => { parts[p.k] = (parts[p.k] || 0) + p.pts / N; });
  }
  out.sort((a, b) => a - b);
  return { mean: out.reduce((a, b) => a + b, 0) / N, p10: pct(out, 0.1), p25: pct(out, 0.25), p50: pct(out, 0.5), p90: pct(out, 0.9), all: out, parts };
}
const rows = [], targets = {};
for (const [label, map, starter] of [['A', 'A', false], ['B', 'B', false], ['starter', 'A', true]]) {
  for (const skill of ['casual', 'careful']) {
    const r = run(map, skill, starter, label.charCodeAt(0));
    rows.push({ set: label, skill, mean: r.mean.toFixed(1), p10: r.p10, p25: r.p25, p50: r.p50, p90: r.p90,
      parts: Object.entries(r.parts).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', ') });
    if (skill === 'casual') targets[label] = starter ? r.p10 : r.p25;   // the first game: a casual player wins 9 in 10
  }
}
console.table(rows.map((r) => ({ set: r.set, skill: r.skill, mean: r.mean, p10: r.p10, p25: r.p25, p50: r.p50, p90: r.p90 })));
rows.forEach((r) => console.log(r.set, r.skill, '|', r.parts));
// Win rates against the targets.
for (const [label, map, starter] of [['A', 'A', false], ['B', 'B', false], ['starter', 'A', true]]) {
  for (const skill of ['casual', 'careful']) {
    const r = run(map, skill, starter, label.charCodeAt(0) + 101);
    console.log('win %', label, skill, (100 * r.all.filter((t) => t >= targets[label]).length / N).toFixed(0) + '% (target ' + targets[label] + ')');
  }
}
if (args.includes('--seats')) {
  for (const n of [2, 3, 4]) {
    const wins = new Array(n).fill(0), rnd = H.rng(11, n, 3);
    for (let i = 0; i < N; i++) {
      const r = B.playPass('HATCH-' + (1000 + i * 13), i % 2 ? 'B' : 'A', new Array(n).fill('casual'), rnd);
      const best = Math.max.apply(null, r.res);
      r.res.forEach((t, s) => { if (t === best) wins[s] += 1 / r.res.filter((x) => x === best).length; });
    }
    console.log(n + ' players: seat win %', wins.map((w) => (100 * w / N).toFixed(1)).join(' / '));
  }
}
if (args.includes('--write')) {
  const file = path.join(__dirname, '..', 'games', 'piphatchery', 'data', 'targets.js');
  const src = fs.readFileSync(file, 'utf8').replace(/D\.TARGETS = \{[^}]*\};/, 'D.TARGETS = ' + JSON.stringify(targets).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ').replace('{', '{ ').replace(/}$/, ' }') + ';');
  fs.writeFileSync(file, src);
  console.log('wrote', file, JSON.stringify(targets));
}
