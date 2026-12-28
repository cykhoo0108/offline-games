// Chess puzzles, step 1 (node, build time only, not shipped): our computer plays itself and keeps every position
// where the side to move has a forced mate in 1-3, or is threatened with mate in 1. Seeded, so the same --seed gives
// the same games. Writes candidates (JSON lines) for tools/chess-puzzles.js.
//   node tools/chess-mine.js --games 60 --seed 1 --out $KIROCREW_SCRATCH/ch-gen.jsonl
'use strict';
const fs = require('fs');
const C = require('../games/chess/chess.js');
const CM = require('../games/chess/chess-mate.js');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const GAMES = +arg('games', 20), SEED = +arg('seed', 1), OUT = arg('out', 'ch-gen.jsonl');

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
for (let gi = 0; gi < GAMES; gi++) {
  const gid = 'g' + SEED + '-' + gi, rand = rng(SEED * 1000 + gi);
  // Each side: a depth (1-3) and some noise, so games differ and mistakes happen.
  const lv = [0, 1].map(() => ({ depth: 1 + Math.floor(rand() * 3), noise: 30 + Math.floor(rand() * 150) }));
  // A few random moves first, so openings differ.
  const g = C.create();
  const opening = 4 + Math.floor(rand() * 5);
  for (let i = 0; i < opening && !g.result; i++) { const l = C.moves(g); C.play(g, l[Math.floor(rand() * l.length)]); }
  let kept = 0;
  while (!g.result && g.moves.length < 200) {
    const fen = C.fen(g.pos);
    if (g.moves.length >= 16) {
      let n = 0;
      try { n = new CM.MateSearch({ maxNodes: 2e5 }).len(C.parse(fen), 3); } catch (e) { n = -1; }
      if (n > 0) { fs.writeSync(out, JSON.stringify({ fen, game: gid, kind: 'mate', n }) + '\n'); found++; kept++; }
      else if (n === 0 && !C.inCheck(g.pos)) {
        let t = 0;
        try { t = CM.threat(fen, 1, { maxNodes: 1e5 }); } catch (e) { t = 0; }
        if (t === 1) { fs.writeSync(out, JSON.stringify({ fen, game: gid, kind: 'defend' }) + '\n'); found++; }
      }
    }
    const L = lv[g.pos.turn >> 3], keep = C.LEVELS.medium;
    C.LEVELS.medium = { depth: L.depth, ms: 1e9, noise: L.noise };
    const r = C.think(g, { level: 'medium', rand });
    C.LEVELS.medium = keep;
    if (!r) break;
    C.play(g, r.m);
  }
  process.stderr.write(gid + ' plies ' + g.moves.length + ' ' + (g.result ? g.result.reason : 'cut') + ' kept ' + kept + ' total ' + found + '\n');
}
fs.closeSync(out);
