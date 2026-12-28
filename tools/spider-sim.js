// Spider casual-bot sim (Linked games Phase 7.2): win rates for 1, 2, 4 suits and the mode ideas.
// The bot plays like a casual person: it takes the best-looking move most of the time, misses some moves,
// never looks ahead, and avoids going back to a board it has seen. It may Restart a deal (tries).
// Run: node tools/spider-sim.js [deals=200] [tries=3] [only=name,name]
'use strict';
const SP = require('../games/spider/spider.js');
const T = require('./spider-probe.js');

const RULES = {
  's1': { ns: 1 }, 's2': { ns: 2 }, 's4': { ns: 4 },
  'colour-move': { ns: 4, colour: true },
  'cells8': { ns: 4, ncol: 8, cells: 2 },
  'cells10': { ns: 4, ncol: 10, cells: 2 },
  'cells10-1': { ns: 4, ncol: 10, cells: 1 },
  'colour-move-cell1': { ns: 4, colour: true, cells: 1 },
  'colour-move-cell2': { ns: 4, colour: true, cells: 2 },
  's2-cells1': { ns: 2, cells: 1 },
  's4-cells4': { ns: 4, cells: 4 },
  'alt4': { ns: 4, alt: true },
  'alt4-cell1': { ns: 4, alt: true, cells: 1 },
  'colour-build': { ns: 4, colour: true, build: true },
};
// Skill: before each deal the bot thinks over up to BOT.think boards (moves that look useful only), misses some moves,
// then plays toward the best board it found (a person planning a little, not a solver).
const BOT = { miss: +(process.env.MISS || 0.15), think: +(process.env.THINK || 150), cellTry: !!process.env.CELLTRY };

// Lower is better: runs not home, face-down cards, cards not in order, full cells.
function score(b) {
  let h = (8 - b.home.length) * 20;
  for (let i = 0; i < b.ncol; i++) {
    const col = b.cols[i];
    h += b.down[i] * 4;
    for (let k = Math.max(b.down[i], 1); k < col.length; k++) {
      if (!T.linked(b, col[k], col[k - 1])) h += T.fits(col[k], col[k - 1]) ? 1 : 3;
      else if (!b.alt && SP.suit(col[k], b.ns) !== SP.suit(col[k - 1], b.ns)) h += 0.5;   // colour run, mixed suits: must split later
    }
    if (!col.length) h -= 3;
  }
  for (const c of b.cells) if (c >= 0) h += 2;
  return h;
}
// The best board reachable from b without a deal, within BOT.think boards. Returns the board.
function think(b, me, seen) {
  let best = b, bs = score(b), open = [b], n = 0;
  while (open.length && n < BOT.think) {
    // take the best open board (small lists; linear scan is fine)
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    n++;
    for (const m of T.moves(cur)) {
      if (me() < BOT.miss) continue;
      const w = T.worth(cur, m), fill = cur.stock.length && T.emptyCols(cur) && !T.isCell(cur, m[1]) && !cur.cols[m[1]].length;
      if (w <= 0 && !fill && !(T.isCell(cur, m[1]) && BOT.cellTry)) continue;
      const nb = T.clone(cur); T.apply(nb, m);
      const k = T.key(nb);
      if (seen.has(k)) continue;
      seen.add(k);
      nb.f = score(nb);
      if (T.won(nb)) return nb;
      // a deal needs no empty column: a board with one only counts if nothing better
      const sc = nb.f + (nb.stock.length && T.emptyCols(nb) ? 0.5 : 0);
      if (sc < bs) { bs = sc; best = nb; }
      open.push(nb);
    }
  }
  return best;
}
function play(rule, seed, attempt) {
  const rng = SP.mulberry32((seed * 2654435761 + 977) >>> 0);
  let b = T.make(SP.shuffle(rng), rule);
  const me = SP.mulberry32((seed * 40503 + attempt * 7919 + 3) >>> 0);
  for (let round = 0; round < 40; round++) {
    const seen = new Set([T.key(b)]);
    b = think(b, me, seen);
    if (T.won(b)) { HOMES += 8; return true; }
    if (!b.stock.length) { HOMES += b.home.length; return false; }
    if (T.emptyCols(b)) {
      // fill each empty column with the top card of the tallest column
      for (let e = 0; e < b.ncol; e++) if (!b.cols[e].length) {
        let tall = -1;
        for (let i = 0; i < b.ncol; i++) if (b.cols[i].length > 1 && (tall < 0 || b.cols[i].length > b.cols[tall].length)) tall = i;
        if (tall < 0) { HOMES += b.home.length; return false; }
        T.apply(b, [tall, e, 1]);
      }
    }
    T.apply(b, [T.STOCK]);
  }
  HOMES += b.home.length;
  return T.won(b);
}
let HOMES = 0;

const deals = +(process.argv[2] || 200), tries = +(process.argv[3] || 3);
const only = process.argv[4] ? process.argv[4].split(',') : Object.keys(RULES);
console.log('rule | win 1 try | win in ' + tries + ' tries (' + deals + ' deals) | runs home a game | time');
for (const name of only) {
  let w1 = 0, wn = 0; HOMES = 0; let games = 0;
  const t0 = Date.now();
  for (let s = 1; s <= deals; s++) {
    let ok = false;
    for (let a = 0; a < tries && !ok; a++) { ok = play(RULES[name], s, a); games++; if (ok && a === 0) w1++; }
    if (ok) wn++;
  }
  console.log(name + ' | ' + (100 * w1 / deals).toFixed(1) + '% | ' + (100 * wn / deals).toFixed(1) + '% | homes/game ' + (HOMES / games).toFixed(2) + ' | ' + ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
