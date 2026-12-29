// Writes games/codewords/retired.js: the grids that hold a word from
// tools/codewords/unsafe.txt, per base list. Not shipped. Run after build.js:
//   node tools/codewords/retire.js
// A retired grid is never a new game or a future daily; only a saved game or a past daily opens it.
const fs = require('fs');
const path = require('path');
const CW = require('../../games/codewords/codewords.js');
const OUT = path.join(__dirname, '../../games/codewords/retired.js');

function unsafeWords() {
  return fs.readFileSync(path.join(__dirname, 'unsafe.txt'), 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#')).join(' ').split(/\s+/).filter(Boolean).map((w) => w.toUpperCase());
}
// Base lists hold the grids; levels 5-7 reuse the grids of 1-3.
const BASES = [1, 2, 3, 4, 8, 9];
function retired(bad) {
  const out = {};
  for (const lv of BASES) {
    out[lv] = [];
    for (let i = 0; i < CW.listSize(lv); i++) {
      const p = CW.fromCode(CW.formatCode(lv, i));
      if (p.slots.some((s) => bad.has(s.cells.map((c) => p.grid[c]).join('')))) out[lv].push(i);
    }
  }
  return out;
}
if (require.main === module) {
  const r = retired(new Set(unsafeWords()));
  const body = BASES.map((lv) => '    ' + lv + ': [' + r[lv].join(',') + ']').join(',\n');
  fs.writeFileSync(OUT, `// Codewords grids that are never a new game or a future daily: each holds a word
// from tools/codewords/unsafe.txt (kids play these games). Per base list (levels
// 5-7 use the grids of 1-3). Made by node tools/codewords/retire.js. Data only.
// A saved game or a past daily on one still opens; a typed code or a link to one does not.
(function (root) {
  var R = {
${body}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.CodewordsRetired = R;
})(typeof window !== 'undefined' ? window : globalThis);
`);
  for (const lv of BASES) console.log('Q' + lv, r[lv].length, 'of', CW.listSize(lv));
}
module.exports = { unsafeWords, retired };
