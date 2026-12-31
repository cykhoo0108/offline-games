// Test helper: the Pip Star Crew data with chapter 2 added (chapter 1 files + ch2/files.js), as the page will
// build it once ch2 is wired into index.js. Tables today's star.js does not know yet (towns, people from
// CONTRACT.md) are kept aside in X and checked by the ch2 tests. Once the ch1-v2 engine lands they join D.
'use strict';
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const star = require('../games/rpg/scenario/star/star.js');
const S1 = require('../games/rpg/scenario/star/index.js');
const C2 = require('../games/rpg/scenario/star/ch2/files.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'star');
const ids1 = require(path.join(dir, 'ids.js')), ids2 = require(path.join(dir, C2.IDS));

function load() {
  const files = S1.FILES.filter((f) => f !== 'ids.js').concat(C2.FILES).filter((f, i, a) => a.indexOf(f) === i);
  const parts = files.map((f) => JSON.parse(JSON.stringify(require(path.join(dir, f)))));
  const known = star.TABLES.concat(['start', 'exp', 'rules', 'text', 'file']);
  const X = {};
  parts.forEach((p) => Object.keys(p).forEach((t) => { if (known.indexOf(t) < 0) { X[t] = Object.assign(X[t] || {}, p[t]); delete p[t]; } }));
  const ids = {};
  new Set(Object.keys(ids1).concat(Object.keys(ids2))).forEach((t) => { ids[t] = (ids1[t] || []).concat(ids2[t] || []); });
  const idsCore = {};
  Object.keys(ids).forEach((t) => { if (star.TABLES.indexOf(t) >= 0) idsCore[t] = ids[t]; });
  const D = star.join(parts);
  return { D, X, ids, idsCore, bad: RPG.checkIds(D, idsCore, star.TABLES), files };
}
module.exports = { load };
