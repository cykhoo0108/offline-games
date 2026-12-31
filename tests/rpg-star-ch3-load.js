// Test helper: the Pip Star Crew data for chapters 1-3. Chapter 3 is not in index.js / ids.js yet (the integrator
// adds it), so this joins index.js's files with ch3/files.js, merges ch3/ids.js into the id lists and applies
// ch3's learnAdd table to the hero learn lists (the way star.js will once ENGINE NEEDS 1 lands).
'use strict';
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const star = require('../games/rpg/scenario/star/star.js');
const S = require('../games/rpg/scenario/star/index.js');
const C3 = require('../games/rpg/scenario/star/ch3/files.js');
const ids0 = require('../games/rpg/scenario/star/ids.js');
const ids3 = require('../games/rpg/scenario/star/ch3/ids.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'star');

function load() {
  const files = S.FILES.concat(C3.FILES);
  const parts = files.filter((f) => f !== 'ids.js').map((f) => require(path.join(dir, f)));
  const ids = {};
  for (const t of Object.keys(ids0)) ids[t] = ids0[t].slice();
  for (const t of Object.keys(ids3)) ids[t] = (ids[t] || []).concat(ids3[t]);
  // learnAdd: not a star.js table yet; take it out of its part and append it to the owners' learn lists.
  // Parts are copied first so the cached modules stay as they are.
  const learnAdd = {};
  const clean = parts.map((p) => { const q = JSON.parse(JSON.stringify(p)); if (q.learnAdd) { Object.assign(learnAdd, q.learnAdd); delete q.learnAdd; } return q; });
  for (const h of Object.keys(learnAdd)) {
    const p = clean.find((q) => q.heroes && q.heroes[h]);
    if (!p) throw new Error('learnAdd: no hero ' + h);
    p.heroes[h].learn = p.heroes[h].learn.concat(learnAdd[h]).sort((a, b) => a[0] - b[0]);
  }
  const own = {};
  C3.FILES.forEach((f) => { const p = require(path.join(dir, f)); Object.keys(p).forEach((t) => { if (t !== 'file' && t !== 'learnAdd') own[t] = (own[t] || []).concat(Object.keys(p[t])); }); });
  const def = star.build(clean, ids);
  const D = def.data;
  return { D, def, ids, ids3, own, learnAdd, files, bad: RPG.checkIds(D, ids, star.TABLES) };
}
module.exports = { load };
