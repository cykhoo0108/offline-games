// Pip Hatchery bots for sims (not shipped). casual: a human-like first-timer (looks at a few choices, slips 20% of
// the time, thinks only about now); careful: weighs every choice, no slips. Both use the same rules as the app.
'use strict';
const H = require('../games/piphatchery/piphatchery.js');
const D = H.D;

const SKILL = {
  casual: { slip: 0.2, look: 6, tourBudget: 400, danger: 0.8, pathTry: 3, build: false, exitW: 0.5 },
  careful: { slip: 0, look: 99, tourBudget: 20000, danger: 1.4, pathTry: 1, build: true, exitW: 1 }
};

function rndPick(a, rnd) { return a[Math.floor(rnd() * a.length)]; }

// What goods are worth to this sheet now.
function worth(s, goods) {
  let v = 0;
  for (const k of Object.keys(goods || {})) {
    const n = goods[k];
    if (k === 'L') v += 1.0 * n;
    else if (k === 'F') v += 1.4 * n;
    else if (k === 'X') v += 2.0 * n;
    else if (k === 'C') v += 0.9 * n;
    else if (k === 'P') v += (H.pathCount(s) < 14 ? 0.8 : 0.3) * n;
    else if (k === 'S') v += (s.Dg - s.S > s.E - 1 ? 1.2 : 0.5) * n;
    else if (H.isAttr(k)) v += H.spots(s.g, D.ATTR[k].shape).length ? 2.2 : 0;
    else if (k === 'A') v += 2.0;
  }
  return v;
}
function bestPick(s, f) {
  if (f.or) return worth(s, f.or[1]) > worth(s, f.or[0]) ? 1 : 0;
  if (f.any) return s.F < 2 ? 'F' : 'X';
  return undefined;
}
function faceWorth(s, die) { const f = H.face(die); return worth(s, H.goodsOf(f, bestPick(s, f))); }

// ---- the map ----
// Distance (steps over open ground) from each square to the path network (paths and the squares by the Gate).
function netDist(s) {
  const g = s.g, dist = g.map(() => Infinity), q = [];
  g.forEach((v, i) => { if (v === '+' || (v === '.' && H.links(g, i).some((k) => g[k] === 0))) { dist[i] = 0; q.push(i); } });
  while (q.length) {
    const i = q.shift();
    for (const j of H.nbs(i)) if ((g[j] === '.' || g[j] === '=') && dist[j] === Infinity) { dist[j] = dist[i] + 1; q.push(j); }
  }
  return dist;
}
function placeSpot(s, what, sk, rnd) {
  const spots = H.spots(s.g, H.shapeOf(what));
  if (!spots.length) return null;
  const dist = netDist(s);
  const score = (sp) => Math.min.apply(null, sp.cells.map((c) => Math.min.apply(null, H.nbs(c).map((j) => dist[j])))) + rnd() * 0.5;
  let look = spots;
  if (sk.look < spots.length) { look = []; for (let i = 0; i < sk.look; i++) look.push(rndPick(spots, rnd)); }
  if (rnd() < sk.slip) return rndPick(look, rnd).cells;
  look.sort((a, b) => score(a) - score(b));
  return look[0].cells;
}
// Lay spare paths toward untoured buildings and open exits.
function layPaths(s, sk, rnd) {
  let guard = 0;
  while (s.P > 0 && guard++ < 10) {
    const g = s.g, dist = g.map(() => Infinity), q = [];
    s.b.forEach((b, bi) => {
      if (bi === 0 || b.lost || b.x) return;
      b.cells.forEach((c) => H.nbs(c).forEach((j) => { if ((g[j] === '.' || g[j] === '=') && dist[j] > 0) { dist[j] = 0; q.push(j); } }));
    });
    D.EXITS.forEach((e, k) => { const i = H.idx(e.x, e.y); if (!s.exits[k] && (g[i] === '.' || g[i] === '=')) { dist[i] = 0; q.push(i); } });
    while (q.length) { const i = q.shift(); for (const j of H.nbs(i)) if ((g[j] === '.' || g[j] === '=') && dist[j] === Infinity) { dist[j] = dist[i] + 1; q.push(j); } }
    const can = [];
    g.forEach((v, i) => { if (H.canPath(g, i) && dist[i] < Infinity) can.push(i); });
    if (!can.length) return;
    can.sort((a, b) => dist[a] - dist[b]);
    const pick = rnd() < sk.slip ? rndPick(can, rnd) : can[Math.floor(rnd() * Math.min(sk.pathTry, can.length))];
    H.layPath(s, pick);
  }
}
function placeAll(s, sk, rnd) {
  s.place.sort((a, b) => (b.indexOf('build:') === 0) - (a.indexOf('build:') === 0));
  while (s.place.length) {
    const w = s.place[0];
    if (sk.build && H.isAttr(w) && H.attrCount(s, w) >= 2 && s.builds.some((id) => !s.built[id])) { H.skipPlace(s, 0); continue; }
    const cells = placeSpot(s, w, sk, rnd);
    if (!cells || !H.placeAt(s, 0, cells)) H.skipPlace(s, 0);
  }
}

// ---- jobs ----
function hatchWorth(s) {
  let best = 0;
  for (const b of D.BEASTS) {
    const z = s.bz[b.id];
    if (z.n >= D.MAX_KIND || !H.payPlan(s, b.id)) continue;
    if (!H.penOk(s, b.id) && !H.spots(s.g, H.shapeOf('pen:' + b.id)).length) continue;
    best = Math.max(best, b.pts + b.cheer * 0.6 - b.danger * 0.5);
  }
  return best ? best * 1.4 + 1 : 0;
}
function jobChoices(s, i) {
  const out = [];
  const f = H.face(s.rs.dice[i]);
  out.push({ job: 'hatch', v: hatchWorth(s) });
  out.push({ job: 'forage', opt: s.F < 2 ? 'F' : 'L', v: s.F < 2 ? 1.5 : 2 });
  const wantS = s.Dg + 2 > s.S + s.E;
  out.push({ job: 'stash', opt: wantS ? 'S' : 'C', v: wantS ? 2.2 : 1.7 });
  const attr = ['w', 'h', 't'].find((k) => H.attrCount(s, k) < 2 && H.spots(s.g, D.ATTR[k].shape).length);
  out.push(attr && H.pathCount(s) >= 3 ? { job: 'craft', opt: attr, v: 2.4 } : { job: 'craft', opt: 'P', v: H.pathCount(s) < 12 ? 2.3 : 1 });
  const ep = bestPick(s, f), eg = H.goodsOf(f, ep), clean = {};
  Object.keys(eg).forEach((k) => { if (!H.isAttr(k)) clean[k] = eg[k]; });
  out.push({ job: 'echo', opt: ep, v: worth(s, clean) });
  return out;
}
function doJobs(s, sk, rnd) {
  // Do the non-hatch job first, so a Forage can feed the Hatch.
  const plan = [0, 1].map((i) => {
    const ch = jobChoices(s, i).map((c) => Object.assign(c, { v: c.v - sk.danger * H.jobCost(s, i, c.job) + rnd() * 0.6 }));
    ch.sort((a, b) => b.v - a.v);
    return rnd() < sk.slip ? rndPick(ch.slice(0, 3), rnd) : ch[0];
  });
  if (plan[0].job === plan[1].job && plan[0].job === 'hatch') plan[1] = jobChoices(s, 1).filter((c) => c.job !== 'hatch').sort((a, b) => b.v - a.v)[0];
  const order = plan[0].job === 'hatch' ? [1, 0] : [0, 1];
  for (const i of order) {
    const p = plan[i];
    if (!H.doJob(s, i, p.job, p.opt)) H.doJob(s, i, 'forage', 'L');
    if (p.job === 'hatch') hatchAll(s, sk, rnd);
  }
}
function hatchAll(s, sk, rnd) {
  let guard = 0;
  while (s.rs.hatch > 0 && guard++ < 8) {
    const can = D.BEASTS.filter((b) => H.canHatch(s, b.id).ok);
    if (!can.length) break;
    can.sort((a, b) => (b.pts - b.danger * 0.4) - (a.pts - a.danger * 0.4));
    const b = rnd() < sk.slip ? rndPick(can, rnd) : can[0];
    const need = H.canHatch(s, b.id).pen;
    const cells = need ? placeSpot(s, 'pen:' + b.id, sk, rnd) : null;
    if (!H.hatch(s, b.id, cells)) break;
  }
  H.endHatch(s);
}
// Coins: Home Keepers and cheap Keepers first; Big Builds when we can finish them soon; a Shield swap when danger runs.
function spend(s, sk, rnd) {
  if (s.Dg - s.S > s.E + 1 && s.C >= 2) H.swap(s, 'S');
  let guard = 0;
  while (s.C > 0 && guard++ < 12) {
    const opts = H.HOME_IDS.concat(s.keepers, s.builds).filter((id) => H.canPay(s, id));
    if (!opts.length) break;
    const left = (id) => H.costOf(id) - (s.pay[id] || 0);
    const homeDone = H.HOME_IDS.every((id) => s.hired[id]) && s.keepers.every((id) => s.hired[id] || H.costOf(id) > 3);
    const pri = (id) => (sk.build && homeDone && H.BUILD[id] ? -10 + left(id) : left(id) + (H.BUILD[id] ? 1 : 0));
    opts.sort((a, b) => pri(a) - pri(b));
    H.pay(s, rnd() < sk.slip ? rndPick(opts, rnd) : opts[0]);
  }
}
function sheetTurn(s, sk, rnd) {
  const picks = {};
  H.gainNeeds(s).forEach((n) => { picks[n.key] = bestPick(s, n.face); });
  H.gain(s, picks);
  placeAll(s, sk, rnd);
  doJobs(s, sk, rnd);
  placeAll(s, sk, rnd);
  spend(s, sk, rnd);
  placeAll(s, sk, rnd);
  layPaths(s, sk, rnd);
}
function parkTurn(g, sk, rnd) {
  const s = H.curSheet(g);
  layPaths(s, sk, rnd);
  spend(s, sk, rnd); placeAll(s, sk, rnd); layPaths(s, sk, rnd);
  const route = H.bestTour(s, sk.exitW, sk.tourBudget);
  H.parkTour(g, route);
  while (s.park.step === 'mishap') {
    const opts = H.mishapOptions(s), pref = ['sparks', 'paths', 'attr', 'pen'];
    H.parkMishap(g, pref.find((m) => opts.indexOf(m) >= 0) || 'pen');
  }
  H.parkDone(g);
}

// Draft value of a die for a sheet: its goods now plus a bit for the danger it keeps off the table.
function draftScore(s, die, sk, rnd) { return faceWorth(s, die) + 0.25 * H.face(die).d + rnd() * (sk.slip ? 1.2 : 0.2); }

// A whole solo game. Returns { g, score, sheet }.
function playSolo(code, map, skill, rnd, starter) {
  const sk = SKILL[skill] || SKILL.casual;
  const g = H.newGame({ mode: 'solo', code, map, starter });
  const easy = ['kinds3', 'cheer15', 'esc2', 'beasts8', 'keep4', 'attr3', 'tour3', 'nomish', 'stomper', 'exit9'];
  const goals = g.deal.goals.slice().sort((a, b) => easy.indexOf(a) - easy.indexOf(b) + (rnd() - 0.5) * (sk.slip ? 6 : 1)).slice(0, 3);
  H.pickGoals(g, goals);
  while (!g.over) {
    if (g.phase === 'draft') {
      const s = g.sheets[0], d = g.draft;
      const free = d.by.map((x, i) => (x === -1 ? i : -1)).filter((i) => i >= 0);
      free.sort((a, b) => draftScore(s, d.pool[b], sk, rnd) - draftScore(s, d.pool[a], sk, rnd));
      H.soloPick(g, free[0]); H.soloPick(g, free[1]);
      const rest = d.by.map((x, i) => (x === -1 ? i : -1)).filter((i) => i >= 0);
      const v = (i, o) => faceWorth(s, d.pool[i]) - sk.danger * H.face(d.pool[o]).d;
      H.soloSplit(g, v(rest[0], rest[1]) >= v(rest[1], rest[0]) ? rest[0] : rest[1]);
    } else if (g.phase === 'turns') { sheetTurn(H.curSheet(g), sk, rnd); if (!H.sheetDone(g)) throw new Error('stuck ' + H.waiting(H.curSheet(g))); }
    else if (g.phase === 'park') parkTurn(g, sk, rnd);
    else throw new Error('phase ' + g.phase);
  }
  return { g, sheet: g.sheets[0], score: H.score(g.sheets[0]) };
}

// Pass the phone with bots in every seat (for the seat-spread check). skills: one per seat.
function playPass(code, map, skills, rnd) {
  const g = H.newGame({ mode: 'pass', code, map, names: skills.map((k, i) => 'Bot ' + (i + 1)) });
  while (!g.over) {
    if (g.phase === 'draft') {
      const seat = H.drafter(g), s = H.sheetOfSeat(g, seat), sk = SKILL[skills[seat]], d = g.draft;
      const free = d.by.map((x, i) => (x === -1 ? i : -1)).filter((i) => i >= 0);
      free.sort((a, b) => draftScore(s, d.pool[b], sk, rnd) - draftScore(s, d.pool[a], sk, rnd));
      H.pick(g, free[0]);
    } else if (g.phase === 'turns') { const s = H.curSheet(g); sheetTurn(s, SKILL[skills[s.seat]], rnd); if (!H.sheetDone(g)) throw new Error('stuck'); }
    else if (g.phase === 'park') parkTurn(g, SKILL[skills[H.curSheet(g).seat]], rnd);
  }
  return { g, res: g.sheets.map((s) => H.score(s).total) };
}

module.exports = { SKILL, playSolo, playPass, sheetTurn, parkTurn, worth };
