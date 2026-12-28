// Chess puzzles, step 2 (node, build time only, not shipped): proves every candidate with our own solver
// (games/chess/chess-mate.js), keeps the good ones (offline-apps-design/new-ideas/chess-puzzles/DESIGN.md) and writes
// games/chess/data/puzzles.js. Sources:
//   --gen <file.jsonl>  our own self-play positions (tools/chess-mine.js)
//   --li  <file.csv>    a slice of the Lichess puzzle database (lichess_db_puzzle.csv, CC0, database.lichess.org):
//                       we take the position and the answer line only (as search hints); ids, ratings, themes and game
//                       links are not shipped. The rating picks the tier. Every mate is proved again by our solver.
// tests/logic-chess-puzzles.test.js proves every shipped puzzle again.
//   node tools/chess-puzzles.js --gen $KIROCREW_SCRATCH/ch-gen.jsonl --li $KIROCREW_SCRATCH/src/lichess.csv
'use strict';
const fs = require('fs'), path = require('path');
const C = require('../games/chess/chess.js');
const CM = require('../games/chess/chess-mate.js');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = arg('out', path.join(__dirname, '../games/chess/data/puzzles.js'));
// How many of each group; at most this share from our own games (the Lichess slice fills the rest).
const WANT = { m1: 48, m2: 60, m3: 48, m45: 30, def: 44 };
const GEN_SHARE = { m1: 0.35, m2: 0.4, m3: 0.4, m45: 0.3, def: 0.5 };
// Mate in 1: at most this many of one pattern, so the group is not one mate over and over.
const PAT_CAP = 4, POOL = 1500;
const VAL = [0, 100, 300, 320, 500, 900, 0];

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
// Clocks reset (no 50-move draw inside a puzzle); en passant kept only when a capture is really there.
function norm(fen) {
  const f = fen.trim().split(/\s+/);
  let p;
  try { p = C.parse(f.slice(0, 4).join(' ') + ' 0 1'); } catch (e) { return null; }
  const out = C.fen(p).split(' ');
  if (out[3] !== '-' && !C.legal(p).some((m) => C.flag(m) === 2)) out[3] = '-';
  const g = C.create(out.join(' '));
  if (g.result) return null;
  // The side not to move may not be in check.
  if (C.attacked(p.b, p.king[(p.turn ^ 8) >> 3], p.turn)) return null;
  return out.join(' ');
}
// Material of the side to move minus the other side's.
function material(fen) {
  const p = C.parse(fen); let s = 0;
  for (let q = 0; q < 128; q++) if (!(q & 0x88) && p.b[q]) s += ((p.b[q] & 8) === p.turn ? 1 : -1) * VAL[p.b[q] & 7];
  return s;
}
const S = (o) => new CM.MateSearch(Object.assign({ maxNodes: 2e6 }, o || {}));
function capped(fn, c) {
  try { return fn(c); } catch (e) { if (e.message === 'node cap') return [null, 'slow']; throw e; }
}
function hintsFor(c) { return c.line ? { first: hintMap(c.fen, c.line) } : {}; }
function hintMap(fen, line) {
  // Position key -> move int, for the attacker's moves of the known line.
  const p = C.parse(fen), out = {};
  for (let i = 0; i < line.length; i++) {
    const m = CM.find(C.fen(p), line[i]);
    if (!m) break;
    if (i % 2 === 0) out[p.lo + ':' + p.hi] = m;
    C.make(p, m);
  }
  return out;
}

// A mate candidate -> puzzle fields, or [null, reason].
function mate(c) { return capped(mate0, c); }
function mate0(c) {
  const fen = c.fen, t0 = Date.now(), s = S(Object.assign({ maxNodes: c.n >= 4 ? 1.5e6 : 2e6 }, hintsFor(c)));
  const p = C.parse(fen);
  const n = s.len(p, Math.min(5, c.n || 3));
  if (!n) return [null, 'no mate'];
  if (c.n && n !== c.n && c.src === 'li') return [null, 'other length'];
  const keys = s.keys(p, n).map(C.token);
  const same = keys.every((k) => k.slice(0, 4) === keys[0].slice(0, 4));
  if (keys.length > 2 || !same) return [null, 'cook'];
  if (c.src === 'gen' && material(fen) > 500) return [null, 'too far ahead'];
  const g = n === 1 ? 'm1' : n === 2 ? 'm2' : n === 3 ? 'm3' : 'm45';
  const full = n <= 3;
  let tree;
  try { tree = S({ maxNodes: 4e6 }).tree(C.parse(fen), n, full); } catch (e) { return [null, 'slow tree']; }
  const ms = Date.now() - t0;
  if (n >= 4 && ms > 2500) return [null, 'slow to prove'];
  const k0 = keys[0], check = (() => { const q = C.parse(fen); C.make(q, CM.find(fen, k0)); return C.inCheck(q); })();
  let tier;
  if (n === 1) tier = 'e';
  else if (c.rating) tier = n >= 4 ? 'h' : c.rating < 1500 ? 'e' : c.rating < 1950 ? 'm' : 'h';
  else tier = n === 2 ? (check ? 'e' : 'm') : n === 3 ? (check ? 'm' : 'h') : 'h';
  if (n === 3 && tier === 'e') tier = 'm';
  if (n >= 4) tier = 'h';
  const out = { g, n, tier, fen, ok: tree, nodes: s.nodes, ms };
  if (n === 1) out.pat = CM.pattern(fen, k0);
  if (!full) out.part = 1;
  return [out];
}

// A defend candidate: you to move, not in check, they threaten mate (in 1, or Hard: in 2), only 1-2 safe moves.
function defend(c) { return capped(defend0, c); }
function defend0(c) {
  const fen = c.fen, p = C.parse(fen);
  if (C.inCheck(p)) return [null, 'in check'];
  if (S({ maxNodes: 1e6 }).len(C.parse(fen), 2)) return [null, 'own mate'];
  if (CM.threat(fen, 1, { maxNodes: 5e5 }) !== 1) return [null, 'no threat'];
  if (Math.abs(material(fen)) > (c.src === 'gen' ? 400 : 700)) return [null, 'uneven'];
  const all = C.legal(p).map(C.token);
  if (all.length < 10) return [null, 'few moves'];
  const after = (tk) => C.parse(CM.play(fen, [tk]));
  const safe1 = all.filter((tk) => !S({ maxNodes: 5e5 }).len(after(tk), 1));
  const safe2 = safe1.filter((tk) => !S({ maxNodes: 1.5e6 }).len(after(tk), 2));
  const piece = (l) => l.length === 1 || (l.length === 2 && l[0].slice(0, 2) === l[1].slice(0, 2));
  let k, ok;
  if (safe2.length && piece(safe2) && safe1.length > safe2.length && safe1.length <= 6) { k = 2; ok = safe2; }
  else if (safe1.length && piece(safe1) && safe2.length === safe1.length) { k = 1; ok = safe1; }
  else return [null, 'many safe'];
  const tree = {};
  const keep = C.LEVELS.hard;
  C.LEVELS.hard = { depth: 3, ms: 1e9, noise: 0 };
  ok.forEach((tk) => {
    const g = C.create(fen);
    C.play(g, tk);
    const r = C.think(g, { level: 'hard' });
    tree[tk] = r ? r.tk : null;
  });
  C.LEVELS.hard = keep;
  if (Object.values(tree).some((v) => !v)) return [null, 'no reply'];
  const takes = /x/.test(C.san(C.parse(fen), CM.find(fen, ok[0]), C.legal(C.parse(fen))));
  const king = (C.parse(fen).b[C.sqOf(ok[0].slice(0, 2))] & 7) === 6;
  const tier = k === 2 ? 'h' : takes || king ? 'e' : 'm';
  return [{ g: 'def', n: 1, k, tier, fen, ok: tree }];
}

// ---- read the sources ----
const cands = [], seen = new Set();
function add(fen0, src, game, kind, extra) {
  const fen = norm(fen0);
  if (!fen || seen.has(fen + kind)) return;
  seen.add(fen + kind);
  cands.push(Object.assign({ fen, src, game, kind, h: hash(fen + kind) }, extra || {}));
}
const genFile = arg('gen'), liFile = arg('li');
if (genFile) fs.readFileSync(genFile, 'utf8').split('\n').filter(Boolean).forEach((l) => { const o = JSON.parse(l); add(o.fen, 'gen', o.game, o.kind, { n: o.n }); });
if (liFile) {
  let rows = fs.readFileSync(liFile, 'utf8').split('\n').slice(1).filter(Boolean);
  rows.forEach((r) => {
    const f = r.split(','), fen0 = f[1], ms = f[2].split(' '), rating = +f[3], pop = +f[5], plays = +f[6], themes = f[7];
    const mt = /mateIn(\d)/.exec(themes);
    if (!mt || pop < 80 || plays < 300) return;
    const n = +mt[1];
    // The first move is theirs (it sets the puzzle up); the rest is the answer.
    const t0 = CM.tokenOf(fen0, ms[0]);
    if (!t0) return;
    const fen = CM.play(fen0, [t0]);
    const line = [];
    let at = fen;
    for (const u of ms.slice(1)) { const t = CM.tokenOf(at, u); if (!t) return; line.push(t); at = CM.play(at, [t]); }
    const game = 'li:' + f[8].replace(/^.*\/game\//, '').slice(0, 8);   // to keep at most one a game; never shipped
    add(fen, 'li', game, 'mate', { n, rating, line });
    // Before their move the other side could have stopped the mate: a Stop the mate candidate.
    if (n <= 2) add(fen0, 'li', game, 'defend', { rating });
  });
}
cands.sort((a, b) => a.h - b.h);
process.stderr.write('candidates ' + cands.length + ' (gen ' + cands.filter((c) => c.src === 'gen').length + ')\n');

// ---- prove and pick ----
const got = { m1: [], m2: [], m3: [], m45: [], def: [] }, perGame = {}, why = {};
const full = (g) => got[g].length >= WANT[g];
const genFull = (g) => got[g].filter((p) => p.src === 'gen').length >= Math.round(WANT[g] * GEN_SHARE[g]);
const tierN = (g, t) => got[g].filter((p) => p.tier === t).length;
let tried = 0;
const pool = [];
for (const pass of ['gen', 'li']) {
  for (const c of cands) {
    if (c.src !== pass) continue;
    if (Object.keys(got).every((g) => g === 'm1' ? pool.length >= POOL : full(g))) break;
    if ((perGame[c.game] || 0) >= (pass === 'gen' ? 2 : 1)) continue;
    if (c.kind === 'defend' ? full('def') : c.n && c.src === 'li' && full(c.n === 1 ? 'm1' : c.n === 2 ? 'm2' : c.n === 3 ? 'm3' : 'm45')) continue;
    if (pass === 'gen' && c.kind === 'defend' && genFull('def')) continue;
    tried++;
    if (tried % 200 === 0) process.stderr.write('tried ' + tried + ' ' + JSON.stringify(Object.fromEntries(Object.entries(got).map(([k, v]) => [k, v.length]))) + '\n');
    const m1 = c.kind === 'mate' && c.n === 1;
    if (m1 && pool.length >= POOL) continue;
    const [pz, no] = c.kind === 'mate' ? mate(c) : defend(c);
    if (!pz) { why[no] = (why[no] || 0) + 1; continue; }
    if (pz.g === 'm1') { pz.src = c.src; pz.game = c.game; pool.push(pz); continue; }
    if (full(pz.g) || (pass === 'gen' && genFull(pz.g))) continue;
    // Stop the mate: most with a threat of mate in 1; at most 30% Hard ones (a threat in 2).
    if (pz.g === 'def' && pz.k === 2 && got.def.filter((p) => p.k === 2).length >= Math.round(WANT.def * 0.3)) continue;
    // A mix of tiers: in Mate in 2 and Stop the mate keep room for Medium and Hard.
    if ((pz.g === 'm2' || pz.g === 'def') && pz.tier === 'e' && tierN(pz.g, 'e') >= WANT[pz.g] * 0.45) continue;
    pz.src = c.src;
    got[pz.g].push(pz);
    perGame[c.game] = (perGame[c.game] || 0) + 1;
  }
}
// Mate in 1 from the pool: the rarest patterns first, PAT_CAP at most of each, our own games first in each pattern.
(function () {
  const by = {};
  pool.forEach((p) => (by[p.pat] = by[p.pat] || []).push(p));
  Object.values(by).forEach((l) => l.sort((a, b) => (a.src === 'gen' ? 0 : 1) - (b.src === 'gen' ? 0 : 1)));
  const pats = Object.keys(by).sort((a, b) => by[a].length - by[b].length || a.localeCompare(b));
  process.stderr.write('mate in 1 pool ' + pool.length + ' ' + JSON.stringify(Object.fromEntries(pats.map((k) => [k, by[k].length]))) + '\n');
  const used = {};
  let round = 0;
  while (got.m1.length < WANT.m1 && round < PAT_CAP) {
    for (const k of pats) {
      if (got.m1.length >= WANT.m1) break;
      const genN = got.m1.filter((p) => p.src === 'gen').length;
      const l = by[k], i = l.findIndex((p) => !used[p.fen] && (perGame[p.game] || 0) < 2 && (p.src !== 'gen' || genN < WANT.m1 * GEN_SHARE.m1));
      if (i < 0) continue;
      const p = l.splice(i, 1)[0];
      used[p.fen] = 1; perGame[p.game] = (perGame[p.game] || 0) + 1;
      got.m1.push(p);
    }
    round++;
  }
})();
process.stderr.write('dropped: ' + JSON.stringify(why) + '\n');

// ---- order and write ----
const order = { e: 0, m: 1, h: 2 };
const list = [];
['m1', 'm2', 'm3', 'm45', 'def'].forEach((g) => {
  let ps = got[g].sort((a, b) => order[a.tier] - order[b.tier] || a.n - b.n || (a.nodes || 0) - (b.nodes || 0) || a.fen.localeCompare(b.fen));
  if (g === 'm1') {
    // Round robin over the patterns, so two puzzles in a row are never the same kind while there is a choice.
    const by = {};
    ps.forEach((p) => (by[p.pat] = by[p.pat] || []).push(p));
    const pats = Object.keys(by).sort((a, b) => by[b].length - by[a].length || a.localeCompare(b));
    const out = [];
    while (out.length < ps.length) pats.forEach((k) => { if (by[k].length) out.push(by[k].shift()); });
    ps = out;
  }
  ps.forEach((p, i) => list.push(Object.assign({ id: g + '-' + (i + 1) }, p)));
});
const keep = ['id', 'g', 'n', 'k', 'tier', 'fen', 'ok', 'src', 'pat', 'part'];
const rows = list.map((p) => {
  const o = {};
  keep.forEach((k) => { if (p[k] !== undefined && p[k] !== false) o[k] = p[k]; });
  return '  ' + JSON.stringify(o);
});
const head = '// Chess puzzles (data only). Written by tools/chess-puzzles.js; every one is proved again by\n' +
  '// tests/logic-chess-puzzles.test.js. src: gen = found by our own engine in its own games; li = a position and answer\n' +
  '// from the Lichess puzzle database (CC0, database.lichess.org, see credits.html), proved again by our engine.\n' +
  '// ok: your accepted moves -> 0 (mates now) or [their reply, next ok]. Stop the mate: ok = { safe move: their reply }.\n' +
  '// pat: the kind of mate (Mate in 1). part: only the main line is stored below the key move.\n';
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, head + '(function (root) {\n  \'use strict\';\n  var P = [\n' + rows.join(',\n') + '\n  ];\n' +
  '  if (typeof module !== \'undefined\' && module.exports) module.exports = P;\n  else root.ChessPuzzles = P;\n' +
  '})(typeof window !== \'undefined\' ? window : globalThis);\n');
const count = {};
list.forEach((p) => { const k = p.g + ' ' + p.src + ' ' + p.tier; count[k] = (count[k] || 0) + 1; });
const pats = {};
list.filter((p) => p.g === 'm1').forEach((p) => { pats[p.pat] = (pats[p.pat] || 0) + 1; });
process.stderr.write('wrote ' + list.length + ' puzzles, ' + fs.statSync(OUT).size + ' bytes\n' + JSON.stringify(count) + '\n' + JSON.stringify(pats) + '\n');
