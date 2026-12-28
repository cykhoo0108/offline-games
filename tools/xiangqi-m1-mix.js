// Chinese Chess puzzles: remix Mate in 1 only (node, build time only, not shipped). Keeps the shipped mate in 1
// puzzles that fit the mix caps (tools/xiangqi-puzzles.js M1_CAP, M1_PIECE; X.matePattern), drops near-copies (same
// pattern and same key move), and fills the group back up from new candidates (tools/xiangqi-mine.js --m1), rarest
// pattern first, each proved by the same checks as the full build. Other groups, kept ids and the daily stay as they are.
//   node tools/xiangqi-mine.js --m1 --games 600 --seed 7 --out $KIROCREW_SCRATCH/m1.jsonl
//   node tools/xiangqi-m1-mix.js --gen $KIROCREW_SCRATCH/m1.jsonl
'use strict';
const fs = require('fs'), path = require('path');
const X = require('../games/xiangqi/xiangqi-mate.js');
const B = require('./xiangqi-puzzles.js');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const FILE = path.join(__dirname, '../games/xiangqi/data/puzzles.js');
const WANT = 36;
const LIST = require(FILE);
const old = LIST.filter((p) => p.g === 'm1');

const kept = [], count = {}, piece = {};
const fits = (pat, key) => (count[pat] || 0) < B.M1_CAP && (piece[pat[0]] || 0) < B.M1_PIECE &&
  !kept.some((p) => p.pat === pat && p.key === key);
const take = (p) => { kept.push(p); count[p.pat] = (count[p.pat] || 0) + 1; piece[p.pat[0]] = (piece[p.pat[0]] || 0) + 1; };
const before = {};
old.forEach((p) => {
  const key = Object.keys(p.ok)[0], pat = X.matePattern(p.fen, key);
  before[pat] = (before[pat] || 0) + 1;
  if (fits(pat, key)) take(Object.assign({}, p, { pat, key }));
});
const nKept = kept.length;

// New candidates: proved, one a game, not a position we already have; rarest pattern first.
const seen = new Set(LIST.map((p) => p.fen)), games = new Set(), pool = [];
fs.readFileSync(arg('gen'), 'utf8').split('\n').filter(Boolean).forEach((l) => {
  const o = JSON.parse(l), c = B.norm(o.fen);
  if (!c || seen.has(c.fen) || games.has(o.game)) return;
  const [pz] = B.mate(Object.assign({ n: 1 }, c));
  if (!pz || pz.g !== 'm1' || pz.stale) return;
  seen.add(c.fen); games.add(o.game);
  pool.push(pz);
});
while (kept.length < WANT) {
  const ok = pool.filter((p) => !p.used && fits(p.pat, p.key));
  if (!ok.length) break;
  ok.sort((a, b) => (count[a.pat] || 0) - (count[b.pat] || 0) || (piece[a.pat[0]] || 0) - (piece[b.pat[0]] || 0) || a.nodes - b.nodes);
  ok[0].used = true;
  take(ok[0]);
}
// Ids: kept puzzles keep theirs (saved stars stay with them); new ones go on after the highest.
let next = Math.max(...old.map((p) => +p.id.split('-')[1])) + 1;
kept.forEach((p) => { if (!p.id) p.id = 'm1-' + next++; p.src = p.src || 'gen'; });
// Tile order: take turns by mating piece, so the first tiles are not all one piece.
const by = {};
kept.forEach((p) => (by[p.pat[0]] = by[p.pat[0]] || []).push(p));
const order = [];
for (let i = 0; order.length < kept.length; i++) 'RNCP'.split('').forEach((k) => { if (by[k] && by[k][i]) order.push(by[k][i]); });

const keys = ['id', 'g', 'n', 'k', 'tier', 'fen', 'ok', 'src', 'quiet', 'stale', 'part'];
const row = (p) => { const o = {}; keys.forEach((k) => { if (p[k] !== undefined && p[k] !== false) o[k] = p[k]; }); return '  ' + JSON.stringify(o); };
const text = fs.readFileSync(FILE, 'utf8').split('\n');
const first = text.findIndex((l) => l.startsWith('  {"id":"m1-'));
const out = text.filter((l) => !l.startsWith('  {"id":"m1-'));
out.splice(first, 0, ...order.map((p, i) => row(p) + ','));
fs.writeFileSync(FILE, out.join('\n'));
const after = {};
kept.forEach((p) => (after[p.pat] = (after[p.pat] || 0) + 1));
process.stderr.write('pool ' + pool.length + ', kept ' + nKept + ' of ' + old.length + ', new ' + (kept.length - nKept) + '\n' +
  'before ' + JSON.stringify(before) + '\nafter  ' + JSON.stringify(after) + '\n');
