// Explore games (v1.247.0) rules. Pure logic (no DOM), loaded by the home page and by tests/logic-explore.test.js.
// A profile has a fixed list of 15 games (js/menu/explore-data.js). We show the first SHOW of them that are not
// in My games, in list order. The last profile picked is kept in og.explore.v1 = { profile: id }. Nothing else is saved.
(function (root) {
  'use strict';
  var Data = root.ExploreData || (typeof require === 'function' ? require('./explore-data.js') : null);
  var E = { KEY: 'og.explore.v1', SHOW: 4, PROFILES: Data.PROFILES };

  E.profile = function (id) {
    for (var i = 0; i < E.PROFILES.length; i++) if (E.PROFILES[i].id === id) return E.PROFILES[i];
    return null;
  };
  // The picks for one profile: { shown: [{ id, why }] (at most n, in rank order), left: how many of the 15 are not
  // in mine, total: 15 }. mine: the My games ids. known(id): false for an id the menu does not have (skipped).
  E.picks = function (id, mine, n, known) {
    var p = E.profile(id), have = {}, left = [];
    if (!p) return { shown: [], left: 0, total: 0 };
    (Array.isArray(mine) ? mine : []).forEach(function (g) { have[g] = true; });
    p.games.forEach(function (g) {
      if (!have[g.id] && (!known || known(g.id))) left.push(g);
    });
    return { shown: left.slice(0, n == null ? E.SHOW : n), left: left.length, total: p.games.length };
  };
  // What the saved value says, or null when it names no profile.
  E.saved = function (v) {
    return v && typeof v === 'object' && E.profile(v.profile) ? v.profile : null;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  else root.Explore = E;
})(typeof window !== 'undefined' ? window : globalThis);
