// Chinese Chess puzzles, step 2 (node, build time only, not shipped): proves every candidate with our own solver
// (games/xiangqi/xiangqi-mate.js), keeps the good ones (offline-apps-design/new-ideas/xiangqi-puzzles/DESIGN.md 2.3),
// and writes games/xiangqi/data/puzzles.js. Sources:
//   --gen  <file.jsonl>  our own self-play positions (tools/xiangqi-mine.js)
//   --wk   <file.json>   maksimKorzh/wukong-xiangqi puzzle_generator/puzzles_verified_sorted.json (MIT): we take the
//                        board position (FEN) only; titles and player names are dropped, every mate is proved again
//   --old  <file.json>   positions copied by hand from public-domain old books: [{ fen, book, year, no, title, en }]
// tests/logic-xiangqi-puzzles.test.js proves every shipped puzzle again.
//   node tools/xiangqi-puzzles.js --gen $KIROCREW_SCRATCH/xq-gen.jsonl --wk $KIROCREW_SCRATCH/src/wk.json
'use strict';
const fs = require('fs'), path = require('path');
const X = require('../games/xiangqi/xiangqi-mate.js');
const XP = require('../games/xiangqi/xiangqi-puzzle.js');
const P = X._p;

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = arg('out', path.join(__dirname, '../games/xiangqi/data/puzzles.js'));
// How many of each group, and the most from the wukong set (the rest are ours).
const WANT = { m1: 36, m2: 50, m3: 40, m45: 20, def: 40 };
const WK_SHARE = 0.5;
// Mate in 1 mix (X.matePattern): at most M1_CAP of one pattern (piece, move shape, check kind) and M1_PIECE of one
// mating piece, so the set is not mostly chariot slides. tests/logic-xiangqi-puzzles.test.js checks the same caps.
const M1_CAP = 4, M1_PIECE = 9;
const VAL = { r: 900, c: 450, n: 400, a: 200, b: 200, p: 100, k: 0 };

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
// Red to move, Red at the bottom. null if the position is not one a game can have.
function norm(fen) {
  const g = X.parse(fen.split(' ').slice(0, 2).join(' '));
  let board = g.board;
  if (g.turn === 'b') board = XP.turnRound(board);
  if (!XP.valid(board, 'r')) return null;
  return { board, fen: X.toFen(board, 'r') };
}
function material(board) {
  let r = 0, b = 0;
  board.forEach((p) => { if (!p) return; const v = VAL[p.toLowerCase()]; if (p === p.toUpperCase()) r += v; else b += v; });
  return r - b;
}
const pos = (board, turn) => P.position(board, turn || 'r');
const S = (o) => new X.MateSearch(Object.assign({ maxNodes: 4e6 }, o || {}));

// A mate candidate -> puzzle fields, or null with a reason.
function mate(c) { return capped(mate0, c); }
function mate0(c) {
  const board = c.board, fen = c.fen, s = S({ maxNodes: 1.5e6 });
  let n;
  try { n = s.len(pos(board), Math.min(5, c.n || 5)); } catch (e) { return [null, 'slow']; }
  if (!n) return [null, 'no mate'];
  const p = pos(board), keys = s.keys(p, n).map((m) => X.sqName(m & 127) + X.sqName(m >> 7));
  if (keys.length > 2 || (keys.length === 2 && keys[0].slice(0, 2) !== keys[1].slice(0, 2))) return [null, 'cook'];
  if (material(board) > 900) return [null, 'too far ahead'];
  const k0 = XP.mv(keys[0]), victim = board[k0[1]], st = X.create(fen);
  X.move(st, k0[0], k0[1]);
  const check = X.inCheck(st.board, 'b');
  // A key move that just takes a free chariot is a mop-up, not a puzzle.
  if (victim === 'r' && !X.allMoves(st.board, 'b').some((m) => m[1] === k0[1])) return [null, 'free chariot'];
  let tree;
  try { tree = S().tree(pos(board), n, n <= 3); } catch (e) { return [null, 'slow tree']; }
  const line = XP.line({ g: 'm', ok: tree });
  const end = X.playMoves(fen, line), es = X.create(end);
  const stale = !X.inCheck(es.board, 'b');
  // Who mates: the piece of the last move.
  const lst = XP.mv(line[line.length - 1]), atEnd = X.parse(end).board[lst[1]].toLowerCase();
  const g = n === 1 ? 'm1' : n === 2 ? 'm2' : n === 3 ? 'm3' : 'm45';
  let tier = 'e';
  if (n === 2) tier = check ? 'e' : 'm';
  else if (n === 3) tier = check && victim !== 'r' && !sac(board, k0, st) ? 'm' : 'h';
  else if (n >= 4) tier = 'h';
  const pat = n === 1 ? X.matePattern(fen, keys[0]) : '';
  return [{ g, n, tier, fen, ok: tree, quiet: !check, stale, by: atEnd, pat, key: keys[0], nodes: s.nodes }];
}
// A search that hits its node cap: drop the candidate.
function capped(fn, c) {
  try { return fn(c); } catch (e) { if (e.message === 'node cap') return [null, 'slow']; throw e; }
}
// The key move puts its piece where Black can take it.
function sac(board, k0, st) { return X.allMoves(st.board, 'b').some((m) => m[1] === k0[1]); }

// A defend candidate: Red to move, not in check, Black threatens mate (in 1, or Hard: in 2), only 1-2 safe moves.
function defend(c) { return capped(defend0, c); }
function defend0(c) {
  const board = c.board, fen = c.fen;
  if (X.inCheck(board, 'r')) return [null, 'in check'];
  try {
    if (S().len(pos(board), 2)) return [null, 'own mate'];
    if (X.mateThreat(fen, 1, { maxNodes: 1e6 }) !== 1) return [null, 'no threat'];
  } catch (e) { return [null, 'slow'] }
  if (Math.abs(material(board)) > 900) return [null, 'uneven'];
  const all = X.allMoves(board, 'r');
  if (all.length < 8) return [null, 'few moves'];
  const after = (m) => { const b = board.slice(); b[m[1]] = b[m[0]]; b[m[0]] = ''; return pos(b, 'b'); };
  let safe1, safe2;
  try {
    safe1 = all.filter((m) => !S({ maxNodes: 1e6 }).len(after(m), 1));
    safe2 = safe1.filter((m) => !S({ maxNodes: 2e6 }).len(after(m), 2));
  } catch (e) { return [null, 'slow'] }
  const piece = (l) => l.length === 1 || (l.length === 2 && l[0][0] === l[1][0]);
  let k, ok;
  if (safe2.length && piece(safe2) && safe1.length > safe2.length && safe1.length <= 6) { k = 2; ok = safe2; }
  else if (safe1.length && piece(safe1) && safe2.length === safe1.length) { k = 1; ok = safe1; }
  else return [null, 'many safe'];
  const tree = {};
  ok.forEach((m) => {
    const st = X.create(fen);
    X.move(st, m[0], m[1]);
    const keep = X.LEVELS.hard;
    X.LEVELS.hard = { depth: 3, ms: 1e9, noise: 0 };
    const r = X.think(st, { level: 'hard' });
    X.LEVELS.hard = keep;
    tree[XP.str(m[0], m[1])] = XP.str(r.f, r.t);
  });
  const m0 = ok[0], takes = !!board[m0[1]];
  const tier = k === 2 ? 'h' : takes || board[m0[0]] === 'K' ? 'e' : 'm';
  return [{ g: 'def', n: 1, k, tier, fen, ok: tree }];
}

// tools/xiangqi-m1-mix.js reuses the checks above.
module.exports = { mate, norm, M1_CAP, M1_PIECE };
if (require.main !== module) return;

// ---- read the sources ----
const cands = [];
const seen = new Set();
function add(fen, src, game, kind, extra) {
  const c = norm(fen);
  if (!c || seen.has(c.fen + kind)) return;
  seen.add(c.fen + kind);
  cands.push(Object.assign({ board: c.board, fen: c.fen, src, game, kind, h: hash(c.fen) }, extra || {}));
}
const genFile = arg('gen'), wkFile = arg('wk'), oldFile = arg('old');
if (genFile) fs.readFileSync(genFile, 'utf8').split('\n').filter(Boolean).forEach((l) => { const o = JSON.parse(l); add(o.fen, 'gen', o.game, o.kind, { n: o.n }); });
if (wkFile) {
  JSON.parse(fs.readFileSync(wkFile, 'utf8')).forEach((o) => {
    // The game it came from (to keep at most 2 a game); never shipped.
    const game = 'wk:' + hash(String(o.description || o.id));
    const m = /in (\d)/.exec(o.title);
    add(o.fen, 'wk', game, 'mate', { n: m ? +m[1] : 5 });
    // A mate in 1 with the other side to move: they must stop it (a defend puzzle).
    if (/in 1 /.test(o.title)) { const f = o.fen.split(' '); add(f[0] + ' ' + (f[1] === 'b' ? 'w' : 'b'), 'wk', game, 'defend'); }
  });
}
const olds = oldFile ? JSON.parse(fs.readFileSync(oldFile, 'utf8')) : [];
cands.sort((a, b) => a.h - b.h);
process.stderr.write('candidates ' + cands.length + '\n');

// ---- prove and pick ----
const got = { m1: [], m2: [], m3: [], m45: [], def: [] }, perGame = {}, why = {};
let staleN = 0;
const full = (g) => got[g].length >= WANT[g];
const wkFull = (g) => got[g].filter((p) => p.src === 'wk').length >= Math.round(WANT[g] * WK_SHARE);
// Ours first, then the wukong set fills what is left.
for (const pass of ['gen', 'wk']) {
  for (const c of cands) {
    if (c.src !== pass) continue;
    if ((perGame[c.game] || 0) >= 2) continue;
    if (Object.keys(got).every(full)) break;
    if (c.kind === 'defend' && full('def')) continue;
    const [pz, no] = c.kind === 'mate' ? mate(c) : defend(c);
    if (!pz) { why[no] = (why[no] || 0) + 1; continue; }
    if (full(pz.g) || (pass === 'wk' && wkFull(pz.g))) continue;
    if (pz.stale && staleN >= 3) continue;
    if (pz.stale) staleN++;
    // Mix of mating pieces: no more than half of a group mated by one kind of piece.
    if (pz.by && got[pz.g].filter((p) => p.by === pz.by).length >= Math.ceil(WANT[pz.g] / 2)) continue;
    if (pz.pat && (got.m1.filter((p) => p.pat === pz.pat).length >= M1_CAP ||
      got.m1.filter((p) => p.pat[0] === pz.pat[0]).length >= M1_PIECE || got.m1.some((p) => p.key === pz.key && p.pat === pz.pat))) continue;
    pz.src = c.src;
    got[pz.g].push(pz);
    perGame[c.game] = (perGame[c.game] || 0) + 1;
  }
}
const oldOut = [];
olds.forEach((o) => {
  const c = norm(o.fen);
  if (!c) { process.stderr.write('old: bad position ' + o.title + '\n'); return; }
  const [pz, no] = mate(Object.assign({}, c));
  if (!pz) { process.stderr.write('old: dropped ' + o.title + ' (' + no + ')\n'); return; }
  pz.g = 'old'; pz.tier = 'h';
  pz.src = { book: o.book, year: o.year, no: o.no, title: o.title, en: o.en };
  oldOut.push(pz);
});
process.stderr.write('dropped: ' + JSON.stringify(why) + '\n');

// ---- write ----
const order = { e: 0, m: 1, h: 2 };
const list = [];
['m1', 'm2', 'm3', 'm45', 'def'].forEach((g) => {
  got[g].sort((a, b) => order[a.tier] - order[b.tier] || a.n - b.n || (a.nodes || 0) - (b.nodes || 0));
  got[g].forEach((p, i) => list.push(Object.assign({ id: g + '-' + (i + 1) }, p)));
});
oldOut.forEach((p, i) => list.push(Object.assign({ id: 'old-' + (i + 1) }, p)));
const keep = ['id', 'g', 'n', 'k', 'tier', 'fen', 'ok', 'src', 'quiet', 'stale', 'part'];
const rows = list.map((p) => {
  const o = {};
  keep.forEach((k) => { if (p[k] !== undefined && p[k] !== false) o[k] = p[k]; });
  if (p.g === 'm45') o.part = 1;   // only the main line after the key move is stored (plus moves that mate at once)
  return '  ' + JSON.stringify(o);
});
const head = '// Chinese Chess puzzles (data only). Written by tools/xiangqi-puzzles.js; every one is proved again by\n' +
  '// tests/logic-xiangqi-puzzles.test.js. src: gen = found by our own engine in its own games; wk = board position\n' +
  '// from maksimKorzh/wukong-xiangqi (MIT, see credits.html), proved again by our engine; { book } = an old book.\n' +
  '// ok: your accepted moves -> 0 (mates now) or [their reply, next ok]. Defend: ok = { safe move: their reply }.\n';
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, head + '(function (root) {\n  \'use strict\';\n  var P = [\n' + rows.join(',\n') + '\n  ];\n' +
  '  if (typeof module !== \'undefined\' && module.exports) module.exports = P;\n  else root.XiangqiPuzzles = P;\n' +
  '})(typeof window !== \'undefined\' ? window : globalThis);\n');
const count = {};
list.forEach((p) => { const k = p.g + ' ' + (typeof p.src === 'string' ? p.src : 'old') + ' ' + p.tier; count[k] = (count[k] || 0) + 1; });
process.stderr.write('wrote ' + list.length + ' puzzles, ' + fs.statSync(OUT).size + ' bytes\n' + JSON.stringify(count, null, 1) + '\n');
