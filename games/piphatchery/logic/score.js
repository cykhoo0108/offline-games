// Pip Hatchery rules, part 5: the score by part, solo goals and ranks. Pure.
(function (root) {
  'use strict';
  var H = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Hatch;
  var D = H.D;

  H.liveOf = function (s, size) {
    return D.BEASTS.filter(function (b) { return !size || b.size === size; }).reduce(function (n, b) { return n + (H.penOk(s, b.id) ? s.bz[b.id].live : 0); }, 0);
  };
  H.toured = function (s) { return s.b.filter(function (b) { return b.k !== 'gate' && b.x && !b.lost; }).length; };
  H.placedBuild = function (s, id) { return s.b.some(function (b) { return b.k === 'build' && b.id === id && !b.lost; }); };
  H.buildPts = function (s, id) {
    var B = H.BUILD[id];
    if (!H.placedBuild(s, id)) return 0;
    if (!B.per) return B.pts;
    var n = B.per === 'toured' ? H.toured(s) : B.per === 'muncher' || B.per === 'stomper' ? H.liveOf(s, B.per) : H.attrCount(s, B.per);
    return B.each * n;
  };
  H.cheerPts = function (c) { return D.CHEER_ROWS[Math.min(D.CHEER_ROWS.length - 1, Math.floor(c / 5))] + Math.max(0, c - D.CHEER_MAX); };

  H.GOAL_CHECK = {
    kinds3: function (s) { return H.liveKinds(s) >= 3; },
    exit9: function (s) { return !!s.exits[3]; },
    nomish: function (s) { return s.mish.length === 0; },
    keep4: function (s) { return Object.keys(s.hired).length >= 4; },
    attr3: function (s) { return ['h', 'w', 't'].every(function (k) { return H.attrCount(s, k) > 0; }); },
    cheer15: function (s) { return s.cheer >= 15; },
    stomper: function (s) { return s.bz.rumblo.n + s.bz.boomtuft.n > 0; },
    tour3: function (s) { return s.best.tour >= 3; },
    beasts8: function (s) { return D.BEASTS.reduce(function (n, b) { return n + s.bz[b.id].n; }, 0) >= 8; },
    esc2: function (s) { return s.E <= 2; }
  };
  H.goalDone = function (s, id) { return !!(H.GOAL_CHECK[id] && H.GOAL_CHECK[id](s)); };

  // The score: { parts: [{ k, label, pts }], total }.
  H.score = function (s) {
    var parts = [], reach = H.reach(s);
    function part(k, label, pts) { parts.push({ k: k, label: label, pts: pts }); }
    part('beasts', 'Beasts', D.BEASTS.reduce(function (n, b) { return n + (H.penOk(s, b.id) ? s.bz[b.id].live * b.pts : 0); }, 0));
    part('home', 'Home Keepers', H.HOME_IDS.filter(function (id) { return s.hired[id]; }).length * 2);
    part('keepers', 'Keepers', s.keepers.filter(function (id) { return s.hired[id]; }).length * 3);
    part('builds', 'Big Builds', s.builds.reduce(function (n, id) { return n + H.buildPts(s, id); }, 0));
    part('exits', 'Exits', D.EXITS.reduce(function (n, e, k) { return n + (s.exits[k] && reach.indexOf(k) >= 0 ? e.v : 0); }, 0));
    part('cheers', 'Cheers', H.cheerPts(s.cheer));
    part('sparks', 'Spare sparks', Math.floor((s.L + s.F + s.X) / 2));
    if (s.goals.length) part('goals', 'Goals', s.goals.filter(function (id) { return H.goalDone(s, id); }).length * D.GOAL_PTS);
    part('escapes', 'Escapes', -s.E);
    return { parts: parts, total: parts.reduce(function (n, p) { return n + p.pts; }, 0) };
  };
  H.rank = function (total) { var r = D.RANKS[0]; D.RANKS.forEach(function (x) { if (total >= x.at) r = x; }); return r.name; };
  H.beastCount = function (s) { return D.BEASTS.reduce(function (n, b) { return n + s.bz[b.id].n; }, 0); };

  if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);
