// Test helper: the Pip Star Crew data (chapters 1-3, from index.js), the ids ids.js lists after its /* ch3 */ marks
// (ids3), the ids the ch3 files define (own) and ch3's learnAdd table.
'use strict';
const fs = require('fs');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const star = require('../games/rpg/scenario/star/star.js');
const S = require('../games/rpg/scenario/star/index.js');
const C3 = require('../games/rpg/scenario/star/ch3/files.js');
const ids = require('../games/rpg/scenario/star/ids.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'star');

// The ids after "/* ch3 */" in each ids.js list (up to the next mark or the list's end).
function ch3Ids() {
  const src = fs.readFileSync(path.join(dir, 'ids.js'), 'utf8'), out = {};
  for (const t of Object.keys(ids)) {
    const k = src.indexOf('    ' + t + ': ['), e = src.indexOf(']', k), body = src.slice(k, e), m = body.indexOf('/* ch3 */');
    if (m < 0) continue;
    const seg = body.slice(m + 9).split('/* ch')[0];
    out[t] = (seg.match(/'([a-z0-9_]+)'/g) || []).map((x) => x.slice(1, -1));
  }
  return out;
}
function load() {
  const D = S.data, own = {};
  let learnAdd = {};
  C3.FILES.forEach((f) => {
    const p = require(path.join(dir, f));
    Object.keys(p).forEach((t) => { if (t === 'learnAdd') learnAdd = Object.assign(learnAdd, p.learnAdd); else if (t !== 'file') own[t] = (own[t] || []).concat(Object.keys(p[t])); });
  });
  return { D, def: S, ids, ids3: ch3Ids(), own, learnAdd, files: S.FILES, bad: RPG.checkIds(D, ids, star.TABLES) };
}
module.exports = { load };
