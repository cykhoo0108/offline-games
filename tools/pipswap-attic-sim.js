// Pip Swap World 8 The Attic Trunk sim (not shipped; v1.235.0, offline-apps-design/linked-games/phase7-2/attic/NOTES.md).
// The casual bot (PipSwap.CASUAL, a first-time player: sees 35% of swaps, slips 25%, misjudges) and the human-like bot
// (PipSwap.HUMAN, the one tools/pipswap-sim.js sets moves with) play each level of Worlds 6, 7 and 8 with its own moves.
// Prints a table a level (moves, casual win %, human win %, star marks) and a band a tier: World 8's casual win % a
// tier must sit inside the band Worlds 6 and 7 make (their lowest to highest level). Bosses: same board each try, the
// bots' eyes differ run to run (seed s * 7919, as tests/logic-pipswap-tiers.test.js plays them).
// --tune [--write]: first set each World 8 level's moves (not the bosses: tools/pipswap-boss.js --tune) so the casual bot
// wins near its tier's World 6-7 mean (TARGET) while the human-like bot stays in the band
// tests/logic-pipswap.test.js asks (its tier's rate +-0.22; the tune keeps it inside +-0.12); star marks from the human bot's moves left (PipSwap.starMarks).
// node tools/pipswap-attic-sim.js [seeds=40] [w6,w7,w8] [--tune [--write]]   e.g. node tools/pipswap-attic-sim.js 100 w8
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../games/pipswap/pipswap.js');
const args = process.argv.slice(2);
const TARGET = { easy: 0.6, medium: 0.38, hard: 0.32 }, HRATE = { easy: 0.88, medium: 0.7, hard: 0.55 };
const SEEDS = +(args.find((a) => /^\d+$/.test(a)) || 40);
const WS = (args.find((a) => /^w[\d,w]+$/.test(a)) || 'w6,w7,w8').split(',').map((x) => +x.replace('w', '') - 1);
if (args.includes('--tune')) tune();

function play(def, human) {
  let won = 0; const left = [];
  for (let s = 1; s <= SEEDS; s++) {
    const seed = def.boss ? s * 7919 : 31337 + s * 131 + def.n * 7;
    const o = E.botRun(def, seed, { human });
    if (o.won) { won++; left.push(o.left); }
  }
  return { pct: 100 * won / SEEDS, left };
}
const tiers = {};
console.log(`Pip Swap Worlds ${WS.map((w) => w + 1).join(', ')}: ${SEEDS} seeds a level, the level's own moves`);
console.log('| World | Level | Id | Tier | Name | Goals | Moves | Casual win % | Human win % | 2 stars at | 3 stars at |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const w of WS) {
  for (const n of E.WORLDS[w].ids) {
    const def = E.level(n), t = E.tierOf(n), c = play(def, 'casual'), h = play(def, true);
    (tiers[w + ':' + t] = tiers[w + ':' + t] || []).push(c.pct);
    console.log(`| ${w + 1} | ${E.label(n)} | ${n} | ${t} | ${def.name} | ${def.goals.map((g) => g.t + (g.sp ? ' ' + g.sp : '') + (g.n ? ' ' + g.n : '')).join(', ')} | ${def.m} | ${c.pct.toFixed(0)} | ${h.pct.toFixed(0)} | ${def.s[0]} | ${def.s[1]} |`);
  }
}
console.log('\n| Tier | ' + WS.map((w) => 'World ' + (w + 1) + ' casual mean (min-max)').join(' | ') + ' |');
console.log('|---|' + WS.map(() => '---').join('|') + '|');
['easy', 'medium', 'hard', 'boss'].forEach((t) => {
  const cell = (w) => { const a = tiers[w + ':' + t] || []; if (!a.length) return '-'; const m = a.reduce((x, y) => x + y, 0) / a.length; return `${m.toFixed(0)} (${Math.min(...a).toFixed(0)}-${Math.max(...a).toFixed(0)})`; };
  console.log(`| ${t} | ${WS.map(cell).join(' | ')} |`);
});

// moves needed by each bot on SEEDS seeds (Infinity: lost), then the m nearest TARGET with the human bot in its band
function tune() {
  const out = [];
  for (const n of E.WORLDS[7].main) {
    const def = E.level(n), t = E.tierOf(n), need = { casual: [], human: [] };
    for (let s = 1; s <= SEEDS; s++) {
      const sd = 9001 * n + s * 104729;
      const c = E.botRun(def, sd, { cap: 80, human: 'casual' }), h = E.botRun(def, sd, { cap: 80, human: true });
      need.casual.push(c.won ? c.used : Infinity); need.human.push(h.won ? h.used : Infinity);
    }
    const at = (a, m) => a.filter((x) => x <= m).length / a.length;
    let m = 0, bd = 1e9;
    for (let k = 6; k <= 60; k++) {
      const hr = at(need.human, k), off = Math.abs(at(need.casual, k) - TARGET[t]) + (Math.abs(hr - HRATE[t]) > 0.12 ? 10 : 0);
      if (off < bd - 1e-9) { bd = off; m = k; }
    }
    const d = Object.assign({}, def, { m }), left = [];
    for (let s = 1; s <= SEEDS; s++) { const o = E.botRun(d, 4242 * n + s * 7919, { human: true }); if (o.won) left.push(o.left); }
    left.sort((a, b) => a - b);
    const sm = E.starMarks(left, m);
    out.push({ n, m, s: sm });
    console.log(`tune ${n} ${def.name}: m ${def.m} -> ${m}, casual ${(100 * at(need.casual, m)).toFixed(0)}%, human ${(100 * at(need.human, m)).toFixed(0)}%, stars ${sm}`);
  }
  if (!args.includes('--write')) return;
  const file = path.join(__dirname, '../games/pipswap/levels.js');
  let src = fs.readFileSync(file, 'utf8');
  for (const o of out) {
    const re = new RegExp(`(\\{ n: ${o.n}, [\\s\\S]*?\\], m: )\\d+, s: \\[\\d+, \\d+\\]`);
    if (!re.test(src)) throw new Error('level ' + o.n + ' not found');
    src = src.replace(re, `$1${o.m}, s: [${o.s[0]}, ${o.s[1]}]`);
  }
  fs.writeFileSync(file, src);
  console.log('wrote ' + out.length + ' levels to games/pipswap/levels.js');
}
