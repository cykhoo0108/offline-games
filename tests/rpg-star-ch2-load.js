// Test helper: the Pip Star Crew data (chapters 1 and 2, from index.js) plus the ids chapter 2 defines
// (ids2: table -> ids defined by the files in ch2/files.js).
'use strict';
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const star = require('../games/rpg/scenario/star/star.js');
const S = require('../games/rpg/scenario/star/index.js');
const C2 = require('../games/rpg/scenario/star/ch2/files.js');
const ids = require('../games/rpg/scenario/star/ids.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'star');

function load() {
  const D = S.data, ids2 = {};
  C2.FILES.forEach((f) => { const p = require(path.join(dir, f)); Object.keys(p).forEach((t) => { if (t !== 'file') ids2[t] = (ids2[t] || []).concat(Object.keys(p[t])); }); });
  return { D, X: D, ids, ids2, bad: RPG.checkIds(D, ids, star.TABLES), files: S.FILES };
}
module.exports = { load };
