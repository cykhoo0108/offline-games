// Build the Sudoku Learn positions (v1.244.0). Not shipped. Run: node tools/sudoku-tutorial/build.js [generated puzzles]
// Walks the list puzzles and seeded generate() puzzles with games/sudoku/sudoku-steps.js (easiest trick first). Each step
// where a lesson's trick is the move (and no easier trick moves) is a candidate; candidates are scored (few pattern
// cells, close together, a single right after) and the best 5-6, from different puzzles, are written to
// games/sudoku/data/lesson-grids.js. tests/logic-sudoku-learn.test.js re-checks every one.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const St = require(path.join(ROOT, 'games/sudoku/sudoku-steps.js'));
const Su = require(path.join(ROOT, 'games/sudoku/sudoku.js'));
require(path.join(ROOT, 'games/sudoku/data/lesson-text.js'));
const LISTS = { hard: 'K', expert: 'X', master: 'S', extreme: 'Z' };
Object.keys(LISTS).forEach((n) => require(path.join(ROOT, 'games/sudoku/lists/' + n + '.js')));
const LS = globalThis.SudokuLessons.lessons;
const NEW = { 'w-wing': 1, 'empty-rect': 1, 'unique-rect': 1, ring: 1 };   // no "A real puzzle": a 4th practice position
const GEN = +process.argv[2] || 6000;
const ORD = St.ORDER, idx = (t) => ORD.indexOf(t);

// ---- the pool ----
const pool = [];
Object.keys(LISTS).forEach((n) => globalThis.SudokuLists[n].forEach((p, i) => pool.push({ p: p.split('').map(Number), code: LISTS[n] + '-' + String(i).padStart(4, '0'), lv: n })));
const rng = Su.mulberry32(20261228);
for (let i = 0; i < GEN; i++) pool.push({ p: Su.generate('hard', rng).puzzle, code: '', lv: 'gen' });

function spread(cells) {
  const rs = cells.map((x) => St.ROW[x]), cs = cells.map((x) => St.COL[x]);
  return Math.max(...rs) - Math.min(...rs) + Math.max(...cs) - Math.min(...cs);
}
function empties(g) { let n = 0; for (let x = 0; x < 81; x++) if (!g[x]) n++; return n; }
// The single a clear makes (a cleared cell left with one note, or a digit left with one spot in a unit it touched).
function thenSingle(g, cm, mv) {
  const g2 = Uint8Array.from(g), c2 = Uint16Array.from(cm);
  St.apply(g2, c2, mv);
  for (const [x] of mv.clear) if (St.POP[c2[x]] === 1) return [x, St.digitsOf(c2[x])[0]];
  for (const [x, m] of mv.clear) {
    for (const u of [St.ROW[x], 9 + St.COL[x], 18 + St.BOX[x]]) for (const d of St.digitsOf(m)) {
      const w = St.UNITS[u].filter((y) => c2[y] & (1 << d));
      if (w.length === 1 && St.POP[cm[w[0]]] > 1) return [w[0], d];
    }
  }
  return null;
}
// The ring lesson's cell must need the ring: it is not a naked or hidden single right now.
function isSingle(cm, pl) {
  const x = pl[0], bit = 1 << pl[1];
  return St.POP[cm[x]] === 1 || [St.ROW[x], 9 + St.COL[x], 18 + St.BOX[x]].some((u) => St.UNITS[u].filter((y) => cm[y] & bit).length === 1);
}
function prefixStuck(g, cm, end) {
  for (let t = 0; t < idx(end); t++) if (St.find(ORD[t], g, cm)) return false;
  return true;
}
function score(L, g, mv, then) {
  const e = empties(g);
  if (L.id === 'rules') return 100 - Math.abs(e - 8) * 4;
  if (L.kind === 'note') return 0;
  if (L.kind === 'place' && L.trick !== 'ring') return 100 - Math.abs(e - (L.id === 'last-cell' ? 34 : 42));
  let s = 100 - 5 * mv.cells.length - 2 * spread(mv.cells) - 4 * Math.abs(mv.clear.length - 2);
  if (then) s += 15;
  if (L.trick === 'simpleColoring' && mv.wrap !== undefined) s -= 200;   // the lesson teaches the trap
  if (L.trick === 'ring') s = 100 - (mv.cells.length - 1) * 100 - Math.abs(e - 40);
  return s;
}

const cand = {}; LS.forEach((L) => { cand[L.id] = []; });
const uses = [];   // per pool puzzle: the tricks its Learn walk used
function keep(L, item) {
  const a = cand[L.id];
  a.push(item);
  if (a.length > 600) { a.sort((x, y) => y.s - x.s); a.length = 300; }
}
const t0 = Date.now();
pool.forEach((P, pi) => {
  const used = {};
  const walk = St.walk(P.p, (g, cm, mv) => {
    used[mv.trick] = 1;
    const m = idx(mv.trick);
    LS.forEach((L) => {
      let C = cm, ask, mv2 = null;
      if (L.kind === 'note') {
        if (m > 2 || empties(g) < 30 || empties(g) > 45) return;
        const F = St.fresh(g).c;
        let best = -1;
        for (let x = 0; x < 81; x++) if (!g[x] && St.POP[F[x]] === 2) { best = x; break; }
        if (best < 0) return;
        keep(L, { s: 0, pi, g: Array.from(g), n: '', a: { m: [best, F[best]] }, t: null });
        return;
      }
      if (!L.notes) {
        if (m > 2) return;   // only where singles still move: keeps it a beginner board
        C = St.fresh(g).c;
        if (!prefixStuck(g, C, L.trick)) return;
        mv2 = St.find(L.trick, g, C);
        if (L.id === 'rules' && empties(g) > 12) return;
        if (L.id === 'last-cell' && empties(g) < 25) return;
      } else {
        const end = L.easy || L.trick, ti = idx(L.trick);
        if (ti === m) mv2 = mv;
        else if (ti > m && idx(end) <= m) mv2 = St.find(L.trick, g, cm);
      }
      if (!mv2) return;
      if (L.trick === 'ring' && (mv2.cells.length !== 1 || mv2.side !== 'ring' || isSingle(cm, mv2.place))) return;
      const then = mv2.clear.length ? thenSingle(g, C, mv2) : null;
      ask = mv2.place ? { p: mv2.place.slice() } : { c: mv2.clear.map((e) => e.slice()) };
      keep(L, { s: score(L, g, mv2, then), pi, g: Array.from(g), n: L.notes ? St.packNotes(C) : '', a: ask, t: then });
    });
  });
  uses.push({ used, solved: walk.solved });
});
console.error('walked', pool.length, 'puzzles in', ((Date.now() - t0) / 1000).toFixed(1), 's');

// ---- pick ----
const LV = ['hard', 'expert', 'master', 'extreme'];
const out = {};
LS.forEach((L) => {
  const a = cand[L.id].sort((x, y) => y.s - x.s), pick = [], seen = {};
  const want = NEW[L.id] ? 6 : 5;
  for (const it of a) {
    if (seen[it.pi]) continue;
    seen[it.pi] = 1; pick.push(it);
    if (pick.length >= want) break;
  }
  const real = realOf(L);
  out[L.id] = { real, pos: pick.map((it) => ({ g: pool[it.pi].p.join(''), b: it.g.join(''), n: it.n, a: it.a, t: it.t })) };
  console.error(L.id.padEnd(14), String(a.length).padStart(4), 'cands, picked', pick.length, pick.map((x) => x.s).join(' '), real || '');
});
// "A real puzzle": a list puzzle whose Learn walk uses the trick and solves, easiest list first.
function realOf(L) {
  if (NEW[L.id]) return '';
  if (L.ch === 1) return L.notes ? 'medium' : 'easy';   // live levels: a new random puzzle
  for (const lv of LV) {
    for (let i = 0; i < pool.length; i++) {
      if (pool[i].lv !== lv || !uses[i].solved) continue;
      const u = uses[i].used;
      if (L.id === 'quads' ? u.nakedQuad || u.hiddenQuad : u[L.trick]) return pool[i].code;
    }
  }
  return '';
}

const head = '// Sudoku Learn positions (v1.244.0). Data only, GENERATED by tools/sudoku-tutorial/build.js: do not edit by hand.\n' +
  '// Per lesson: real (a list code, or a live level, for "A real puzzle") and pos: [Show, Try it, Practice...].\n' +
  '// pos: g givens, b board now (81 digits), n notes (Steps.packNotes; empty: no notes shown), a ask, t the single after.\n' +
  '// a: { p: [cell, digit] } place, { c: [[cell, mask], ...] } clear notes, { m: [cell, mask] } write notes.\n';
const body = 'globalThis.SudokuLessonGrids = {\n' + Object.keys(out).map((id) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(out[id])).join(',\n') + '\n};\n';
fs.writeFileSync(path.join(ROOT, 'games/sudoku/data/lesson-grids.js'), head + body);
console.error('wrote games/sudoku/data/lesson-grids.js', (head + body).length, 'bytes');
