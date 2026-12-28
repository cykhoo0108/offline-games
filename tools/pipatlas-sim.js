// Pip Atlas sim (dev only): the casual bot on every goal set of both maps. Prints a table of the spread and, with
// --write, puts each set's solo target into games/pipatlas/data/targets.js.
// Target = the casual bot's 25th percentile on that set, so a casual player beats it about 3 games in 4.
// Run: node tools/pipatlas-sim.js [games per set, default 40] [--jobs 2] [--write] [--skill casual|careful]
const path = require('path');
const fs = require('fs');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const A = require('../games/pipatlas/logic/game.js');
const B = require('./pipatlas-bot.js');

function sets() {
  const by = {};
  A.D.GOALS.forEach((g) => { (by[g.g] = by[g.g] || []).push(g.id); });
  const out = [];
  by.A.forEach((a) => by.B.forEach((b) => by.C.forEach((c) => by.D.forEach((d) => out.push({ A: a, B: b, C: c, D: d })))));
  return out;
}
// n games of one set on one map: the scores. Codes are fixed (the same for every run), goals forced to the set.
function runSet(map, goals, n, skill) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const code = 'ATL-' + (1000 + ((i * 7919 + 17) % 9000));
    const rnd = A.rng(i * 31 + 5);
    const G = A.newGame({ mode: 'solo', code, map });
    G.goals = goals;
    while (G.phase !== 'over') {
      if (G.phase === 'card') A.draw(G, 0, B.choose(G, 0, rnd, skill));
      else if (G.phase === 'mole') A.moleOk(G);
      else if (G.phase === 'season') A.seasonOk(G);
    }
    out.push(A.total(G, 0));
  }
  return out;
}
const key = (g) => g.A + '.' + g.B + '.' + g.C + '.' + g.D;
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

if (!isMainThread) {
  const { jobs, n, skill } = workerData;
  parentPort.postMessage(jobs.map((j) => ({ map: j.map, k: key(j.goals), s: runSet(j.map, j.goals, n, skill) })));
} else {
  const args = process.argv.slice(2);
  const n = +(args.find((a) => /^\d+$/.test(a)) || 40);
  const ji = args.indexOf('--jobs'), jobsN = Math.min(2, ji >= 0 ? +args[ji + 1] : 2);
  const si = args.indexOf('--skill'), skill = si >= 0 ? args[si + 1] : 'casual';
  const all = [];
  ['A', 'B'].forEach((map) => sets().forEach((goals) => all.push({ map, goals })));
  const parts = Array.from({ length: jobsN }, (_, i) => all.filter((_, k) => k % jobsN === i));
  const t0 = Date.now();
  Promise.all(parts.map((jobs) => new Promise((res, rej) => {
    const w = new Worker(__filename, { workerData: { jobs, n, skill } });
    w.on('message', res); w.on('error', rej);
  }))).then((rs) => {
    const res = [].concat(...rs), T = { A: {}, B: {} }, every = [];
    res.forEach((r) => { T[r.map][r.k] = pct(r.s, 0.25); every.push(...r.s); });
    const tg = [].concat(Object.values(T.A), Object.values(T.B));
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    console.log(`${skill}: ${res.length} sets x ${n} games, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    console.log(`scores: mean ${mean(every).toFixed(1)}, p10 ${pct(every, 0.1)}, p50 ${pct(every, 0.5)}, p90 ${pct(every, 0.9)}`);
    console.log(`targets: min ${Math.min(...tg)}, mean ${mean(tg).toFixed(1)}, max ${Math.max(...tg)} (max / min ${(Math.max(...tg) / Math.min(...tg)).toFixed(2)})`);
    ['A', 'B'].forEach((m) => console.log(`map ${m}: targets mean ${mean(Object.values(T[m])).toFixed(1)}`));
    // the share of games that beat their set's target
    let beat = 0; res.forEach((r) => r.s.forEach((v) => { if (v >= T[r.map][r.k]) beat++; }));
    console.log(`casual games at or over their target: ${(100 * beat / every.length).toFixed(1)}%`);
    if (args.includes('--write')) {
      const file = path.join(__dirname, '..', 'games/pipatlas/data/targets.js');
      const body = ['A', 'B'].map((m) => `    ${m}: ${JSON.stringify(T[m])}`).join(',\n');
      fs.writeFileSync(file, `// Pip Atlas: solo target scores, one per map and goal set ('rows.ponds.market.lines'). Written by tools/pipatlas-sim.js
// (${n} casual-bot games a set; the target is their 25th percentile). Tables only.
(function (root) {
  'use strict';
  var T = {
${body}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else root.AtlasTargets = T;
})(typeof window !== 'undefined' ? window : globalThis);
`);
      console.log('wrote ' + file);
    }
  });
}
