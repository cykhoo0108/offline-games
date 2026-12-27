// Pip Rails start-area audit (v1.222.0): for every map and start stop, how many real choices the first two stretches give.
// Dev-only, not shipped. Run: node tools/piprails-starts.js [--json]
'use strict';
const path = require('path');
const G = path.join(__dirname, '..', 'games', 'piprails', 'logic');
const R = require(path.join(G, 'map.js'));
require(path.join(G, 'rules.js'));
// The start area of one pencil on the map in play: links at the start, the stops and real shapes (landmarks and the
// hub not counted) one and two links away, how many of the 4 shape cards have 2+ first moves, the fewest first moves
// a shape card has, and the mean number of second moves over every first card, first move and second shape card.
function startArea(R, col) {
  const MAP = R.MAP, st = MAP.starts[col], s0 = MAP.stops[st];
  const S = R.newSheet(col, []);
  const n1 = new Set(), n2 = new Set();
  MAP.adj[st].forEach((l) => n1.add(R.other(MAP.links[l], st)));
  n1.forEach((a) => MAP.adj[a].forEach((l) => { const b = R.other(MAP.links[l], a); if (b !== st && !n1.has(b)) n2.add(b); }));
  const syms = (set) => new Set([...set].map((i) => MAP.stops[i].sym).filter(Boolean)).size;
  const wild1 = [...n1].filter((i) => !MAP.stops[i].sym).length;   // landmarks and the hub take any card
  let cards1 = 0, min1 = 99, tot = 0, cnt = 0;
  for (const t of R.SHAPES) {
    S.lines = [[], [], [], []]; S.card = 'L' + t; S.step = 0; S.spent = [];
    const ms = R.moves(S);
    if (ms.length >= 2) cards1++;
    min1 = Math.min(min1, ms.length);
    for (const m of ms) for (const t2 of R.SHAPES) {
      const T = R.newSheet(col, []); T.lines[0] = [m.link]; T.card = 'L' + t2;
      tot += R.moves(T).length; cnt++;
    }
  }
  const W = R.DATA.W, H = R.DATA.H;
  const edge = (s0.c === 0 || s0.c === W - 1 ? 1 : 0) + (s0.r === 0 || s0.r === H - 1 ? 1 : 0);
  // Banner Realms: a start north of the Rimewall is the gates rule's own start (its line has to take a gate south)
  const wallRow = (R.DATA.districts || []).findIndex((row) => row.includes('='));
  // a start on an end of the map rule's own link (a bridge, a stair) is that rule's start: its line can take the link
  // on the first stretch (Hollowmere Vale's green on the Sun Stair: the stairs quest halves when it moves off)
  const ruleEnd = (R.DATA.extra || []).some((e) => (e.a[0] === s0.c && e.a[1] === s0.r) || (e.b[0] === s0.c && e.b[1] === s0.r));
  const north = (!!R.DATA.wall && wallRow >= 0 && s0.r < wallRow) || ruleEnd;
  return { north: north, at: s0.c + ',' + s0.r, links: MAP.adj[st].length, stops1: n1.size, shapes1: syms(n1), kinds1: syms(n1) + wild1, stops2: n2.size, shapes2: syms(new Set([...n1, ...n2])),
    cards1: cards1, min1: min1, avg2: cnt ? tot / cnt : 0, edge: edge ? (edge === 2 ? 'corner' : 'edge') : '' };
}
// The start-area bar (tests/logic-piprails-worlds.test.js): 4+ stops one stretch away, 2+ real shapes among them and
// 4+ kinds (each real shape once, each landmark or hub on its own: they take any card),
// 3+ shape cards with 2+ first moves, 7+ stops two links away, all 4 shapes within two links, 2.5+ second moves on
// average. score: how far short (0 = it passes).
const BAR = { stops1: 4, shapes1: 2, kinds1: 4, cards1: 3, stops2: 7, shapes2: 4, avg2: 2.5 };
function need(x) {
  // north of the Rimewall (Banner Realms) the 2 short rows behind the wall leave few stops two links away: that start
  // is held to the one-stretch bar only (it keeps the gates in play: the sim's 'Through both gates' quest drops from
  // 13% to 1% when it moves south). So is a start on a bridge or stair end (startArea: north is set for it too).
  const fails = Object.keys(BAR).filter((key) => x[key] < BAR[key] && !(x.north && (key === 'stops2' || key === 'avg2')));
  const w = { stops1: 3, shapes1: 2, kinds1: 2, cards1: 2, stops2: 1, shapes2: 2, avg2: 4 };
  return { fails, score: fails.reduce((t, key) => t + w[key] * (BAR[key] - x[key]), 0) };
}
const A = { startArea, need, BAR };
if (require.main !== module) { module.exports = A; return; }
const rows = [];
for (const id of R.ALL_IDS) {
  R.use(id);
  for (const col of R.COLORS) rows.push(Object.assign({ map: id, col: col }, A.startArea(R, col)));
}
if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
else {
  console.log('map     start   at     links  stops1 kinds1 stops2 shapes2 cards1 min1 avg2 edge');
  for (const x of rows) console.log([x.map.padEnd(7), x.col.padEnd(7), x.at.padEnd(6), String(x.links).padEnd(6), String(x.stops1).padEnd(6), (x.shapes1 + '/' + x.kinds1).padEnd(7), String(x.stops2).padEnd(6), String(x.shapes2).padEnd(7), String(x.cards1).padEnd(6), String(x.min1).padEnd(4), x.avg2.toFixed(1).padEnd(4), x.edge].join(' '));
}
