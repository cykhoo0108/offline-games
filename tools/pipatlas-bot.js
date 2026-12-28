// Pip Atlas bots (dev only, not shipped): a casual, human-like player for the solo targets, and a careful one.
// Casual: looks at only a few spots each card (look), takes a random one of those some of the time (slip), and
// thinks one season ahead at most. Careful: every spot, no slips.
const A = require('../games/pipatlas/logic/game.js');

const SKILL = {
  casual: { look: 8, slip: 0.2, ahead: 0.3 },
  careful: { look: 0, slip: 0, ahead: 0.7 }
};

function value(G, g, mapId, si) {
  let v = 0;
  for (let s = si; s < 4; s++) {
    const w = s === si ? 1 : s === si + 1 ? SKILL._ahead : SKILL._ahead / 2;
    if (!w) continue;
    A.D.SEASONS[s].goals.split('').forEach((k) => { v += w * A.SCORE[G.goals[k]](g, mapId).stars; });
  }
  const c = A.coinParts(g, mapId, 0).total;
  return v + c * (4 - si) - A.moleCost(g).length * (4 - si) * 0.8;
}
function sameNext(g, cells, land) {
  let n = 0;
  cells.forEach((i) => A.nbs(i).forEach((j) => { if (g[j] === land) n++; }));
  return n;
}

// One choice for mapper p: { cells, x, y, land }.
function choose(G, p, rnd, skill) {
  const S = SKILL[skill || 'casual'];
  SKILL._ahead = S.ahead;
  const off = A.offer(G, p), g = A.grid(G, p);
  let all = [];
  off.lands.split('').forEach((land) => A.spots(g, off.cells).forEach((sp) => all.push(Object.assign({ land }, sp))));
  if (!all.length) return null;
  if (S.look && all.length > S.look) { A.shuffle(all, rnd); all = all.slice(0, S.look); }
  if (rnd() < S.slip) return all[Math.floor(rnd() * all.length)];
  const base = value(G, g, G.map, G.si);
  let best = null, bv = -Infinity;
  all.forEach((sp) => {
    const h = g.slice(), idx = A.cellsAt(sp.cells, sp.x, sp.y);
    idx.forEach((i) => { h[i] = sp.land; });
    const v = value(G, h, G.map, G.si) - base + sameNext(g, idx, sp.land) * 0.15 + rnd() * 0.05;
    if (v > bv) { bv = v; best = sp; }
  });
  return best;
}

// A whole solo game by one bot. Returns the game.
function play(code, map, skill, seed) {
  const rnd = A.rng(seed || 1);
  const G = A.newGame({ mode: 'solo', code, map });
  let guard = 0;
  while (G.phase !== 'over' && guard++ < 500) {
    if (G.phase === 'card') { const c = choose(G, 0, rnd, skill); if (!c || !A.draw(G, 0, c)) throw new Error('bot could not draw'); }
    else if (G.phase === 'mole') A.moleOk(G);
    else if (G.phase === 'season') A.seasonOk(G);
    else if (G.phase === 'hand') A.handOk(G);
  }
  return G;
}

module.exports = { choose, play, SKILL };
