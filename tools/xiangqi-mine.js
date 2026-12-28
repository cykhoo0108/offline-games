// Chinese Chess puzzles, step 1 (node, build time only, not shipped): our computer plays itself and keeps every
// position where the side to move has a forced mate in 1-5, or is threatened with mate in 1. Seeded, so the same
// --seed gives the same games. Writes candidates (JSON lines) for tools/xiangqi-puzzles.js.
//   node tools/xiangqi-mine.js --games 60 --seed 1 --out $KIROCREW_SCRATCH/xq-gen.jsonl
//   --m1: keep mate in 1 only (fast; for tools/xiangqi-m1-mix.js)
'use strict';
const fs = require('fs');
const X = require('../games/xiangqi/xiangqi-mate.js');
const P = X._p;

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const GAMES = +arg('games', 20), SEED = +arg('seed', 1), OUT = arg('out', 'xq-gen.jsonl');
const M1 = process.argv.includes('--m1');

function rng(a) {
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const out = fs.openSync(OUT, 'a');
let found = 0;
for (let g = 0; g < GAMES; g++) {
  const gid = 'g' + SEED + '-' + g, rand = rng(SEED * 1000 + g);
  // Each side: a depth (2 or 3) and some noise, so games differ and mistakes happen.
  const lv = { r: { depth: 2 + (rand() < 0.5 ? 1 : 0), noise: 40 + Math.floor(rand() * 120) }, b: { depth: 2 + (rand() < 0.5 ? 1 : 0), noise: 40 + Math.floor(rand() * 120) } };
  const st = X.create();
  let kept = 0;
  while (!st.result && st.moves.length < 160) {
    const fen = X.toFen(st.board, st.turn);
    if (M1 && st.moves.length >= 14) {
      if (new X.MateSearch().len(P.position(st.board, st.turn), 1)) { fs.writeSync(out, JSON.stringify({ fen, game: gid, kind: 'mate', n: 1 }) + '\n'); found++; kept++; }
    } else if (st.moves.length >= 14) {
      const p = P.position(st.board, st.turn), S = new X.MateSearch({ maxNodes: 4e5 });
      let n = 0;
      try { n = S.len(p, 3); } catch (e) { n = -1; }
      if (n === 0) { try { n = new X.MateSearch({ maxNodes: 3e5, checksOnly: true }).len(p, 5); } catch (e) { n = 0; } }
      if (n > 0) { fs.writeSync(out, JSON.stringify({ fen, game: gid, kind: 'mate', n }) + '\n'); found++; kept++; }
      else if (n === 0 && !X.inCheck(st.board, st.turn)) {
        let t = 0;
        try { t = X.mateThreat(fen, 1, { maxNodes: 2e5 }); } catch (e) { t = 0; }
        if (t === 1) { fs.writeSync(out, JSON.stringify({ fen, game: gid, kind: 'defend' }) + '\n'); found++; }
      }
    }
    // Levels by hand: LEVELS medium, with this side's depth and noise (no clock, so it is the same every run).
    const L = lv[st.turn], keep = X.LEVELS.medium;
    X.LEVELS.medium = { depth: L.depth, ms: 1e9, noise: L.noise };
    const r = X.think(st, { level: 'medium', rand });
    X.LEVELS.medium = keep;
    if (!r) break;
    X.move(st, r.f, r.t);
  }
  process.stderr.write(gid + ' plies ' + st.moves.length + ' ' + (st.result ? st.result.reason : 'cut') + ' kept ' + kept + ' total ' + found + '\n');
}
fs.closeSync(out);
