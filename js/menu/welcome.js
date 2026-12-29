// First-visit welcome (v1.252.0) rules. Pure logic (no DOM), loaded by the home page and by tests/logic-welcome.test.js.
// A new player (no save data) is asked one question, "What do you like?" (the 8 Explore profiles), and shown 4 games.
// Saved in og.welcome.v1 = { state: 'open' | 'wait' | 'done' }. 'open' while the card is up, so a closed tab shows it
// again; 'wait' when a new player's first visit was a deep link (#explore), so the next plain Home visit still shows it.
(function (root) {
  'use strict';
  var Ex = root.Explore || (typeof require === 'function' ? require('./explore.js') : null);
  var W = { KEY: 'og.welcome.v1', SHOW: 4 };
  // Keys a brand-new visitor can have before they play: the theme, Effects, and this one. Any other key is save data.
  W.QUIET = ['og.theme.v1', 'og.fx.v1', W.KEY];

  // The saved state: 'open', 'wait', 'done' or null (never shown).
  W.state = function (v) {
    return v && typeof v === 'object' && ['open', 'wait', 'done'].indexOf(v.state) >= 0 ? v.state : null;
  };
  // keys: every localStorage key there is now. saved: the og.welcome.v1 value. True when the welcome should show.
  W.fresh = function (keys, saved) {
    var s = W.state(saved);
    if (s === 'open' || s === 'wait') return true;
    if (s === 'done') return false;
    return !(Array.isArray(keys) ? keys : []).some(function (k) { return k != null && W.QUIET.indexOf(String(k)) < 0; });
  };
  // Only on plain Home (no #categories, #explore, #stats): a deep link waits for the next visit.
  W.onHome = function (hash) { return !hash || hash === '#'; };
  // The 4 games for a profile: Explore's rule, the first 4 of its 15 not on Home.
  W.picks = function (profile, mine, known) { return Ex.picks(profile, mine, W.SHOW, known).shown; };
  W.PROFILES = Ex.PROFILES;

  if (typeof module !== 'undefined' && module.exports) module.exports = W;
  else root.Welcome = W;
})(typeof window !== 'undefined' ? window : globalThis);
