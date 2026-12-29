// Pip Delve bots for tools/pipdelve-sim.js. Two players:
// - beginner: a first-time human. Simple greedy rules one card at a time, and a slip on some picks (a random legal
//   card). Takes a better weapon first, drinks when hurt, fights the biggest monster its weapon can take, else the
//   smallest one bare-handed. Runs past a room that looks like it costs 10 or more, or would leave it at 3 or less,
//   but misses that 1 time in 5.
// - careful: tries every order of the room's picks and keeps the best end of room (health, weapon worth); runs past
//   a room when every order costs much more than the room is worth. Not perfect (no look past the room).
'use strict';
const D = require('../games/pipdelve/logic/core.js');

function cards(s) { return s.room.map((c, i) => ({ c, i })).filter((x) => x.c >= 0); }

// The casual player's next pick, no slip. Plain rules of thumb, in order:
// 1. a weapon better than what the current one can still do; 2. a potion when hurt by 3 or more;
// 3. the biggest monster the weapon can fight (small ones, 2-3, bare-handed while healthy, to keep the weapon);
// 4. the smallest monster bare-handed; then whatever is left. A pick that would kill is skipped when another will not.
function casualPick(s) {
  const room = cards(s);
  const mons = room.filter((x) => D.kind(x.c) === 'monster');
  const wps = room.filter((x) => D.kind(x.c) === 'weapon').sort((a, b) => D.val(b.c) - D.val(a.c));
  const pots = room.filter((x) => D.kind(x.c) === 'potion').sort((a, b) => D.val(b.c) - D.val(a.c));
  const wv = s.weapon >= 0 ? D.val(s.weapon) : 0, now = Math.min(wv, D.limit(s) - 1);
  const want = [];
  if (wps.length && D.val(wps[0].c) > now) want.push('p' + wps[0].i);
  if (pots.length && !s.potion && s.hp <= s.max - 3) want.push('p' + pots[0].i);
  const armed = mons.filter((x) => D.canWeapon(s, x.c) && !(D.val(x.c) <= 3 && s.hp >= 10)).sort((a, b) => D.val(b.c) - D.val(a.c));
  armed.forEach((x) => want.push('p' + x.i + 'w'));
  mons.slice().sort((a, b) => D.val(a.c) - D.val(b.c)).forEach((x) => want.push('p' + x.i + 'b'));
  pots.forEach((x) => want.push('p' + x.i));
  wps.forEach((x) => want.push('p' + x.i));
  for (const m of want) {
    const t = D.clone(s);
    if (!D.apply(t, m).error && !(t.over && !t.won)) return m;
  }
  return want[0] || null;
}

// The damage the casual player expects this room to cost: its own picks, no slips.
function casualCost(s) {
  const t = D.clone(s), hp = t.hp;
  for (let k = 0; k < 3 && !t.over; k++) {
    const m = casualPick(t);
    if (!m) break;
    const r = D.apply(t, m);
    if (r.next) break;
  }
  return hp - t.hp;
}

function casual(s, rnd, o) {
  const slip = (o && o.slip != null) ? o.slip : 0.15;
  if (s.picks === 0 && D.canRun(s)) {
    const cost = casualCost(s);
    if ((cost >= 10 || s.hp - cost <= 3) && rnd() >= 0.2) return 'r';
  }
  if (rnd() < slip) {
    const legal = D.moves(s).filter((m) => m !== 'r');
    // A slip is a wrong card, never a wrong way to fight: with the weapon if it can.
    const picks = legal.filter((m) => !(m.endsWith('b') && legal.indexOf(m.slice(0, -1) + 'w') >= 0));
    return picks[Math.floor(rnd() * picks.length)];
  }
  return casualPick(s);
}

// ---- careful ----
const WF = 0.15, CW = 0.7, RUN = 14;
function worth(s) {
  if (s.over) return s.won ? 1000 + s.hp : -1000 + s.hp;
  // The weapon's worth: what it would take off the deck's monsters it can fight, biggest first, each lower than
  // the last (a chain), at a share (not every one will meet it).
  let saved = 0, lim = D.limit(s);
  const wv = s.weapon >= 0 ? D.val(s.weapon) : 0;
  if (s.weapon >= 0) {
    const left = s.deck.filter((c) => D.kind(c) === 'monster').map(D.val).sort((a, b) => b - a);
    for (const v of left) if (v < lim) { saved += Math.min(wv, v); lim = v; }
  }
  // The card carried into the next room.
  let carry = 0;
  for (const c of s.room) {
    if (c < 0) continue;
    const v = D.val(c), k = D.kind(c);
    if (k === 'monster') carry -= (D.canWeapon(s, c) ? Math.max(0, v - wv) : v) * CW;
    else if (k === 'potion') carry += Math.min(v, s.max - s.hp + 6) * 0.4;
    else carry += Math.max(0, v - wv) * 0.3;
  }
  return s.hp + saved * WF + carry;
}
function best(s, depth) {
  const ms = D.moves(s).filter((m) => m !== 'r');
  let top = null;
  for (const m of ms) {
    const t = D.clone(s), r = D.apply(t, m);
    const v = (r.next || t.over || depth <= 1) ? worth(t) : best(t, depth - 1).v;
    if (!top || v > top.v) top = { v, m };
  }
  return top || { v: worth(s), m: null };
}
function careful(s) {
  const face = best(s, 3);
  if (s.picks === 0 && D.canRun(s)) {
    if (face.v < worth(s) - RUN) return 'r';
  }
  return face.m;
}

// casual: plans the room like careful, but slips on some picks (a random legal card) and never looks at the
// weapon's future worth past a rough guess. This is the player the game is tuned for.
function noisy(s, rnd, o) {
  const slip = (o && o.slip != null) ? o.slip : 0.15;
  if (rnd() < slip) {
    const legal = D.moves(s).filter((m) => m !== 'r');
    const picks = legal.filter((m) => !(m.endsWith('b') && legal.indexOf(m.slice(0, -1) + 'w') >= 0));
    return picks[Math.floor(rnd() * picks.length)];
  }
  return careful(s);
}

function play(code, skill, mode, seed, o) {
  const s = D.newGame(code, mode);
  const rnd = D.mulberry32(seed >>> 0);
  let guard = 0;
  while (!s.over && guard++ < 400) {
    const m = skill === 'careful' ? careful(s) : skill === 'beginner' ? casual(s, rnd, o) : noisy(s, rnd, o);
    if (!m || D.apply(s, m).error) throw new Error('bot made a bad move ' + m + ' in ' + code);
  }
  return { won: s.won, score: D.score(s), hp: s.hp, moves: s.moves.length };
}

module.exports = { beginner: casual, casual: noisy, careful, play };
