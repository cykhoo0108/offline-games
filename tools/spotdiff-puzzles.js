#!/usr/bin/env node
// Spot the Difference puzzles: writes games/spotdiff/spotdiff-puzzles.js, the 12 fixed pictures of each
// puzzle (a theme in one look). Dev-only, not shipped. Run: node tools/spotdiff-puzzles.js
// A theme in its own look keeps pictures 1-12 = seeds 1-12 (so old progress maps straight onto it).
// Any other look: seeds from a spot set by the puzzle's name, each kept only when it passes the checks
// (at least 4 kinds of change, a new colour far enough apart in that look), then put in order so the set
// starts easier (fewer differences, bigger ones first). tests/e2e-spotdiff-looks.js then checks the
// pixels of every picture.
const fs = require('fs');
const path = require('path');
const S = require('../games/spotdiff/spotdiff.js');
const LK = require('../games/spotdiff/spotdiff-looks.js');
const N = S.PER_PUZZLE;
// tools/spotdiff-skip.json: pictures tests/e2e-spotdiff-looks.js --all found hard to see (it adds them with --skip).
const SKIP_FILE = path.join(__dirname, 'spotdiff-skip.json');
const REJECT = new Set(fs.existsSync(SKIP_FILE) ? JSON.parse(fs.readFileSync(SKIP_FILE, 'utf8')) : []);

function ok(lv) {
  if (!lv || REJECT.has(lv.code)) return false;
  const st = S.STYLES[lv.style], L = LK.LOOKS[lv.style];
  if (lv.diffs.length < st.diffs[0] || new Set(lv.diffs.map((d) => d.type)).size < 4) return false;
  return lv.diffs.every((d) => {
    const it = lv.left.find((o) => o.id === d.id);
    if (d.type === 'recolour' && L) return LK.deltaE(L.hex[it.col], L.hex[d.col]) >= L.minDE;
    return true;
  });
}
// Easier first: fewer differences, then the smallest changed thing biggest.
function ease(lv) {
  const areas = lv.diffs.map((d) => { const b = S.box(lv.left.find((o) => o.id === d.id)); return b.w * b.h; });
  return lv.diffs.length * 1e6 - Math.min.apply(null, areas);
}
const out = {};
for (const t of S.THEME_LIST) {
  for (const look of S.LOOK_LIST) {
    const id = S.pid(t, look), got = [];
    if (look === S.THEMES[t].style) {
      for (let sd = 1; got.length < N && sd <= S.SEEDS; sd++) if (ok(S.makeLevel(t, sd))) got.push(sd);
    } else {
      let sd = 1 + (S.fnv('puzzle ' + id) % 9000);
      const lvs = [];
      while (lvs.length < N) {
        const lv = S.makeLevel(t, sd, look);
        if (ok(lv)) lvs.push(lv);
        sd = sd % S.SEEDS + 1;
      }
      lvs.sort((a, b) => ease(a) - ease(b) || a.seed - b.seed).forEach((lv) => got.push(lv.seed));
    }
    out[id] = got;
  }
}
const lines = Object.keys(out).map((k) => '    ' + JSON.stringify(k) + ': [' + out[k].join(', ') + ']');
const src = '// Spot the Difference puzzles (data, written by tools/spotdiff-puzzles.js): the 12 seeds of each puzzle,\n' +
  '// "<theme>-<look>", picture 1 first. A theme in its own look is seeds 1-12.\n' +
  '(function (root) {\n  \'use strict\';\n  var P = { SEEDS: {\n' + lines.join(',\n') + '\n  } };\n' +
  '  if (typeof module !== \'undefined\' && module.exports) module.exports = P;\n  else root.SpotDiffPuzzles = P;\n})(this);\n';
fs.writeFileSync(path.join(__dirname, '..', 'games', 'spotdiff', 'spotdiff-puzzles.js'), src);
console.log('puzzles ' + Object.keys(out).length + ', pictures ' + Object.keys(out).length * N);
