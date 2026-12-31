// RPG engine part 4: combos. Two (or more) set techs that sit next to each other in the order strip fuse into one
// move. Most fire in either order; an 'first' combo needs its first part first. Any tier counts (a tech's `base`).
// A foe pin or a Guard between them splits them. Combos never miss and never crit.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  // The base tech of an action ('fire2' counts as 'fire'), or null for a non-tech action.
  RPG.actBase = function (D, act) {
    if (!act || (act.type !== 'tech' && act.type !== 'skill')) return null;
    var T = D.techs[act.tech];
    return T ? (typeof T.base === 'string' ? T.base : act.tech) : null;   // a number `base` is a status land %, not a tier
  };
  // Does a run of actions (in strip order) match a combo? Returns 'yes', 'order' (right parts, wrong order) or ''.
  RPG.comboMatch = function (D, C, acts) {
    if (acts.length !== C.parts.length) return '';
    var bases = acts.map(function (a) { return RPG.actBase(D, a); });
    var left = C.parts.slice();
    for (var i = 0; i < bases.length; i++) {
      var k = left.indexOf(bases[i]);
      if (k < 0) return '';
      left.splice(k, 1);
    }
    if (C.first && bases[0] !== C.first) return 'order';
    return 'yes';
  };
  // Combos are a scenario switch: rules.combos true turns them on (Pip Star Crew). Off (the default): no combo joins,
  // no Combo Book, no combo hints.
  RPG.combosOn = function (D) { return !!(D.rules && D.rules.combos); };
  // Scan a strip: items are { hero, act } or { pin }. Returns the combos that would fire, left to right, with no
  // overlap: [{ id, at, len, state: 'yes' | 'order' }]. able(heroId) says if a hero can act (not down, not dazed).
  RPG.findCombos = function (D, strip, able) {
    if (!RPG.combosOn(D)) return [];
    var out = [], used = {}, ids = RPG.keys(D.combos).sort(function (a, b) { return D.combos[b].parts.length - D.combos[a].parts.length; });
    for (var i = 0; i < strip.length; i++) {
      if (used[i]) continue;
      for (var c = 0; c < ids.length; c++) {
        var C = D.combos[ids[c]], n = C.parts.length, run = strip.slice(i, i + n);
        if (run.length < n || run.some(function (s, j) { return !s.hero || used[i + j] || (s.act && s.act.type === 'guard') || (able && !able(s.hero)); })) continue;
        var m = RPG.comboMatch(D, C, run.map(function (s) { return s.act; }));
        if (m) {
          out.push({ id: ids[c], at: i, len: n, state: m });
          if (m === 'yes') for (var j = 0; j < n; j++) used[i + j] = 1;
          break;
        }
      }
    }
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
