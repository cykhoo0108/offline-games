// Dev tool, not shipped: checks the Nonogram Pip pack (games/nonogram/pip-pack.js). Run: node tools/pack-check.js
// Prints each picture: line-solvable, unknown cells left, widest row and column clue, fill share.
const N = require('../games/nonogram/nonogram.js');
require('../games/nonogram/pip-pack.js');
N.PACK.forEach(function (p, i) {
  const cl = N.clues(p.grid, p.size), r = N.solve(cl, p.size);
  const unk = r.status === 'solved' ? 0 : r.grid.filter(function (x) { return x === -1; }).length;
  const wr = Math.max.apply(null, cl.rows.map(function (c) { return c.length; }));
  const wc = Math.max.apply(null, cl.cols.map(function (c) { return c.length; }));
  const fill = p.grid.filter(Boolean).length / p.grid.length;
  console.log(i, p.title, p.size, 'ok', N.lineSolvable(p.grid, p.size), 'unk', unk, 'row', wr, 'col', wc, 'max', N.MAX_RUNS[p.size], 'fill', fill.toFixed(2));
  if (unk) for (let y = 0; y < p.size; y++) console.log('   ' + p.rows[y] + '  ' + r.grid.slice(y * p.size, y * p.size + p.size).map(function (v) { return v === -1 ? '?' : v ? '#' : '.'; }).join(''));
});
