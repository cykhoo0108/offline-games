// Pip Rails: pick a fair set of starts for one map (v1.222.0). Dev-only, not shipped.
// Every start that clears the start-area bar (tools/piprails-starts.js) and the start rules (its quarter, not a
// landmark, corner or hub-ring stop, off the other side's start of the same pencil, 4+ points from the others, every
// shape card has a first move, a landmark one stretch away) is a candidate; random sets of 4 are simmed (600 games,
// casual and careful bot) and the set with the smallest pencil spread is printed. Run:
// node tools/piprails-startpick.js --map valeb [--tries 30] [--seed 1] [--keep blue,green] (keep these starts)
'use strict';
const path = require('path');
const { execFileSync } = require('child_process');
const R = require('../games/piprails/logic/map.js');
require('../games/piprails/logic/rules.js');
const { startArea, need } = require('./piprails-starts.js');
function arg(n, d) { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }
const ID = arg('map', 'valeb'), TRIES = +arg('tries', 30), KEEP = (arg('keep', '') || '').split(',').filter(Boolean);
let seed = +arg('seed', 1);
function rnd() { seed ^= seed << 13; seed >>>= 0; seed ^= seed >> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; }
const T0 = R.MAPS[ID], W = T0.W, H = T0.H, cx = (W - 1) / 2, cy = (H - 1) / 2;
const quarter = (c, r) => (c < cx ? 0 : 1) + (r < cy ? 0 : 2);
const ring = new Set(T0.hub.ring.map((p) => p.join(',')));
const other = T0.base ? R.MAPS[T0.base] : R.MAPS[ID + 'b'];
R.use(ID);
const cand = {};
for (const col of R.COLORS) {
  cand[col] = [];
  if (KEEP.includes(col)) { cand[col].push(T0.starts[col]); continue; }
  for (const s of R.MAP.stops) {
    if (s.hub || s.mon >= 0 || !s.sym || T0.corners.includes(s.d) || ring.has(s.c + ',' + s.r)) continue;
    if (quarter(s.c, s.r) !== quarter(T0.starts[col][0], T0.starts[col][1])) continue;
    if (other && other.starts[col][0] === s.c && other.starts[col][1] === s.r) continue;
    if (R.COLORS.some((o) => o !== col && T0.starts[o][0] === s.c && T0.starts[o][1] === s.r)) continue;
    const U = Object.assign({}, T0, { starts: Object.assign({}, T0.starts, { [col]: [s.c, s.r] }) });
    R.MAPS[ID] = U; R.forget(ID); R.MAP_ID = null; R.use(ID);
    const S = R.newSheet(col, []); let ok = true, mon = false;
    for (const t of R.SHAPES) { S.card = 'L' + t; const ms = R.moves(S); if (!ms.some((m) => R.MAP.stops[m.to].sym === t || R.MAP.stops[m.to].mon >= 0)) ok = false; if (ms.some((m) => R.MAP.stops[m.to].mon >= 0)) mon = true; }
    if (ok && (mon || ID === 'my') && !need(startArea(R, col)).fails.length) cand[col].push([s.c, s.r]);
    R.MAPS[ID] = T0; R.forget(ID); R.MAP_ID = null; R.use(ID);
  }
}
console.log(ID, Object.entries(cand).map(([c, v]) => c + ' ' + v.length).join(', '));
function sim(starts, casual) {
  const out = execFileSync(process.execPath, [path.join(__dirname, 'piprails-sim.js'), '--map', ID, '--games', '600', '--jobs', '2', '--json', '1'].concat(casual ? ['--casual'] : []), { env: Object.assign({}, process.env, { STARTS: JSON.stringify(starts) }) });
  return JSON.parse(out);
}
const seen = new Set(), res = [];
const sets = [T0.starts];
for (let n = 0; n < TRIES * 20 && sets.length < TRIES; n++) {
  const s = {};
  for (const col of R.COLORS) s[col] = cand[col][Math.floor(rnd() * cand[col].length)];
  if (R.COLORS.some((a) => R.COLORS.some((b) => a < b && Math.hypot(s[a][0] - s[b][0], s[a][1] - s[b][1]) < 4))) continue;
  const key = JSON.stringify(s); if (seen.has(key)) continue; seen.add(key); sets.push(s);
}
for (const s of sets) {
  const a = sim(s, true), b = sim(s, false);
  // the map rule's quest (its id starts 'mr'): how often the casual bot meets it, so a start set keeps the rule in play
  const mr = Object.keys(a.questRates).filter((q) => q.startsWith('mr ')).map((q) => a.questRates[q]).join('/');
  res.push({ s, spread: Math.max(a.pencilSpreadPct, b.pencilSpreadPct), casual: a.mean, careful: b.mean, ca: a.pencilSpreadPct, cb: b.pencilSpreadPct, mr });
  console.log(JSON.stringify(s), 'casual', a.mean, a.pencilSpreadPct + '%', 'careful', b.mean, b.pencilSpreadPct + '%', 'rule quest', mr + '%');
}
res.sort((x, y) => x.spread - y.spread);
console.log('BEST', JSON.stringify(res[0]));
