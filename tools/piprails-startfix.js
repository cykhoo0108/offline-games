// Pip Rails: fix start-area dead spots on one map (v1.222.0). Dev-only, not shipped.
// Greedy: each step takes the one edit that cuts the start-area shortfall most: swap the shapes of two plain stops,
// or move a start to another stop of its quarter. Every rule check of the worlds test still holds (11 of each shape,
// each shape 3-8 on each half, at most 3 (or the map's own most) of one shape in a district, from each start every
// shape card has a first move and a landmark is one stretch away, starts one a quarter, 4+ points apart, off corners,
// landmarks and the hub ring, a B start off A's). Prints the edits and the new shapes rows and starts.
// Run: node tools/piprails-startfix.js --map shores [--max 12] [--nostarts] [--seed-starts '{"green":[7,2]}'] (start from these)
'use strict';
const R = require('../games/piprails/logic/map.js');
require('../games/piprails/logic/rules.js');
const { startArea, need } = require('./piprails-starts.js');
function arg(n, d) { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }
const ID = arg('map', 'shores'), MAX = +arg('max', 12), NOSTARTS = process.argv.includes('--nostarts'), PIN = (arg('pin', '') || '').split(',');   // --pin purple: that start stays
const T0 = R.MAPS[ID];
const W = T0.W, H = T0.H, cx = (W - 1) / 2, cy = (H - 1) / 2;
const k = (c, r) => c + ',' + r;
const ring = new Set(T0.hub.ring.map((p) => k(p[0], p[1])));
const mon = new Set(T0.landmarks.map((m) => k(m.c, m.r)));
const Aside = T0.base ? R.MAPS[T0.base] : null;
const Bside = R.MAPS[ID + 'b'];
const quarter = (c, r) => (c < cx ? 0 : 1) + (r < cy ? 0 : 2);
function distCap(shapes) {
  const n = {};
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const s = shapes[r][c]; if ('dkwb'.includes(s)) { const key = T0.districts[r][c] + s; n[key] = (n[key] || 0) + 1; } }
  return Math.max(...Object.values(n));
}
const CAP = Math.max(3, distCap(T0.shapes));
function penalty(T) {
  R.MAPS[ID] = T; R.forget(ID); R.MAP_ID = null; R.use(ID);
  const M = R.MAP;
  const n = {};
  M.stops.forEach((s) => { if (!s.sym) return; const v = n[s.sym] = n[s.sym] || [0, 0]; if (s.x < cx) v[0]++; if (s.y < cy) v[1]++; });
  for (const t of R.SHAPES) if (n[t].some((x) => x < 3 || x > 8)) return 1e9;
  if (distCap(T.shapes) > CAP) return 1e9;
  let p = 0;
  for (const col of R.COLORS) {
    const S = R.newSheet(col, []); let seen = false;
    for (const t of R.SHAPES) {
      S.card = 'L' + t; S.step = 0; const ms = R.moves(S);
      if (!ms.some((m) => M.stops[m.to].sym === t || M.stops[m.to].mon >= 0)) return 1e9;
      if (ms.some((m) => M.stops[m.to].mon >= 0)) seen = true;
    }
    if (!seen && ID !== 'my') return 1e9;
    const x = startArea(R, col);
    if (ID === 'my' && col === 'orange' && x.shapes1 < 4) return 1e9;   // tests/logic-piprails.test.js: Malaysia's orange reaches all 4 shapes itself
    p += need(x).score;
  }
  return p;
}
function clone(T) { const o = Object.assign({}, T); o.shapes = T.shapes.slice(); o.starts = Object.assign({}, T.starts); return o; }
function set(rows, c, r, ch) { rows[r] = rows[r].slice(0, c) + ch + rows[r].slice(c + 1); }
const plain = [];
// corners keep their shape (Paris: the 4 corners hold 4 different shapes)
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if ('dkwb'.includes(T0.shapes[r][c]) && !T0.corners.includes(T0.districts[r][c])) plain.push([c, r]);
function startOk(T, col, p) {
  if (PIN.includes(col)) return false;
  if (mon.has(k(p[0], p[1])) || ring.has(k(p[0], p[1])) || T0.corners.includes(T0.districts[p[1]][p[0]])) return false;
  const other = Aside || Bside;
  if (other && other.starts && other.starts[col][0] === p[0] && other.starts[col][1] === p[1]) return false;   // off the other side's start of this pencil
  if (quarter(p[0], p[1]) !== quarter(T0.starts[col][0], T0.starts[col][1])) return false;
  return R.COLORS.every((o) => o === col || Math.hypot(T.starts[o][0] - p[0], T.starts[o][1] - p[1]) >= 4);
}
let T = clone(T0);
if (arg('seed-starts')) Object.assign(T.starts, JSON.parse(arg('seed-starts')));
let cur = penalty(T);
const edits = [];
console.log(ID, 'start penalty', cur.toFixed(2));
for (let step = 0; step < MAX && cur > 0; step++) {
  let best = null, bp = cur - 1e-6;
  for (let i = 0; i < plain.length; i++) for (let j = i + 1; j < plain.length; j++) {
    const a = plain[i], b = plain[j];
    const sa = T.shapes[a[1]][a[0]], sb = T.shapes[b[1]][b[0]];
    if (sa === sb) continue;
    const U = clone(T); set(U.shapes, a[0], a[1], sb); set(U.shapes, b[0], b[1], sa);
    const p = penalty(U);
    if (p < bp) { bp = p; best = { U, what: 'swap ' + k(a[0], a[1]) + ' ' + sa + ' <-> ' + k(b[0], b[1]) + ' ' + sb }; }
  }
  if (!NOSTARTS) for (const col of R.COLORS) for (const p of plain) {
    if (!startOk(T, col, p)) continue;
    const U = clone(T); U.starts[col] = p.slice();
    const q = penalty(U) + 0.05;   // a start move costs a little more than a swap
    if (q < bp) { bp = q; best = { U, what: col + ' start ' + T.starts[col] + ' -> ' + p }; }
  }
  // stuck: try moving two starts at once (one start's quarter can be boxed in by another's 4-point gap)
  if (!best && !NOSTARTS) for (const c1 of R.COLORS) for (const c2 of R.COLORS) {
    if (c2 <= c1) continue;
    for (const p of plain) {
      const U0 = clone(T); U0.starts[c1] = p.slice();
      if (quarter(p[0], p[1]) !== quarter(T0.starts[c1][0], T0.starts[c1][1]) || !startOk(Object.assign(clone(T), { starts: Object.assign({}, T.starts, { [c2]: [99, 99] }) }), c1, p)) continue;
      for (const q of plain) {
        if (!startOk(U0, c2, q)) continue;
        const U = clone(U0); U.starts[c2] = q.slice();
        const v = penalty(U) + 0.1;
        if (v < bp) { bp = v; best = { U, what: c1 + ' start ' + T.starts[c1] + ' -> ' + p + ', ' + c2 + ' start ' + T.starts[c2] + ' -> ' + q }; }
      }
    }
  }
  // still stuck: move one failing start and swap two shapes at once
  if (!best && !NOSTARTS) {
    R.MAPS[ID] = T; R.forget(ID); R.MAP_ID = null; R.use(ID);
    const bad = R.COLORS.filter((c) => need(startArea(R, c)).score > 0);
    for (const col of bad) for (const p of plain) {
      if (!startOk(T, col, p)) continue;
      const U0 = clone(T); U0.starts[col] = p.slice();
      for (let i = 0; i < plain.length; i++) for (let j = i + 1; j < plain.length; j++) {
        const a = plain[i], b = plain[j], sa = U0.shapes[a[1]][a[0]], sb = U0.shapes[b[1]][b[0]];
        if (sa === sb) continue;
        const U = clone(U0); set(U.shapes, a[0], a[1], sb); set(U.shapes, b[0], b[1], sa);
        const v = penalty(U) + 0.1;
        if (v < bp) { bp = v; best = { U, what: col + ' start ' + T.starts[col] + ' -> ' + p + ', swap ' + k(a[0], a[1]) + ' ' + sa + ' <-> ' + k(b[0], b[1]) + ' ' + sb }; }
      }
    }
  }
  if (!best) break;
  T = best.U; cur = penalty(T); edits.push(best.what);
  console.log(' ', best.what, '->', cur.toFixed(2));
}
console.log(JSON.stringify({ map: ID, edits, penalty: cur, shapes: T.shapes, starts: T.starts }));
R.MAPS[ID] = T; R.forget(ID); R.MAP_ID = null; R.use(ID);
for (const col of R.COLORS) { const x = startArea(R, col); console.log(' ', col, x.at, 'stops1', x.stops1, 'shapes1', x.shapes1, 'cards1', x.cards1, 'stops2', x.stops2, 'shapes2', x.shapes2, 'avg2', x.avg2.toFixed(2), need(x).fails.join(',')); }
