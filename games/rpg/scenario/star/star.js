// Pip Star Crew scenario: joins the data files into one table set, checks every id, and hands it to the engine.
// No game logic here. Each data file pushes { file, <table>: { id: ... } } onto RPGStarParts (or exports it in node).
(function (root) {
  'use strict';
  var RPG = root.RPG || (typeof require === 'function' ? require('../../engine/rpg.js') : null);
  var TABLES = ['heroes', 'techs', 'combos', 'status', 'foes', 'groups', 'bosses', 'items', 'gear', 'maps', 'dungeons', 'scenes', 'jobs', 'shops', 'towns', 'people'];
  var SINGLE = ['start', 'exp', 'rules', 'text'];
  // Join parts. Two files defining the same id is an error (each job owns its own ids). A later chapter's
  // learnAdd: { heroId: [[lv, techId]] } adds techs to a hero another file owns (merged into a copy, sorted by level).
  // A learnAdd in a chN/ file is learned from chapter N on ([lv, techId, N]), so old chapters play as before.
  function join(parts) {
    var D = {}, from = {}, adds = [];
    TABLES.forEach(function (t) { D[t] = {}; });
    parts.forEach(function (p) {
      Object.keys(p).forEach(function (t) {
        if (t === 'file') return;
        if (t === 'learnAdd') { adds.push(p); return; }
        if (SINGLE.indexOf(t) >= 0) { if (D[t]) throw new Error(p.file + ': ' + t + ' is already set by ' + from[t]); D[t] = p[t]; from[t] = p.file; return; }
        if (TABLES.indexOf(t) < 0) throw new Error(p.file + ': unknown table ' + t);
        Object.keys(p[t]).forEach(function (id) {
          if (D[t][id]) throw new Error(p.file + ': ' + t + " '" + id + "' is already in " + from[t + ':' + id]);
          D[t][id] = p[t][id]; from[t + ':' + id] = p.file;
        });
      });
    });
    adds.forEach(function (p) {
      Object.keys(p.learnAdd).forEach(function (h) {
        var H = D.heroes[h], m = /^ch(\d+)\//.exec(p.file), ch = m ? +m[1] : 0;
        if (!H) throw new Error(p.file + ": learnAdd for no hero '" + h + "'");
        D.heroes[h] = Object.assign({}, H, { learn: H.learn.concat(p.learnAdd[h].map(function (l) { return ch ? [l[0], l[1], ch] : l; })).sort(function (a, b) { return a[0] - b[0]; }) });
      });
    });
    return D;
  }
  function build(parts, ids) {
    var D = join(parts);
    var def = {
      id: 'pipstarcrew', api: 1, name: 'Pip Star Crew', save: 'og.pipstarcrew.v1', data: D, ids: ids,
      hooks: { ending: function () { return D.text.endTitle; } },
      art: root.RPGStarArt || null   // { hero, face, foe, place, placeFill, bg, tiles } from scenario/star/art/
    };
    var bad = RPG.checkIds(D, ids, TABLES);
    if (bad.length) throw new Error('pipstarcrew: ' + bad[0]);
    return RPG.scenario(def);
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { build: build, join: join, TABLES: TABLES };
  else root.RPGScenario = build(root.RPGStarParts || [], root.RPGStarIds);
})(typeof window !== 'undefined' ? window : globalThis);
