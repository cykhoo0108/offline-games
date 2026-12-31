// Pip Picnic progress (v3): Worlds, which levels are open, stars, and moving old saves over. Pure logic (no DOM).
// Save og.pippicnic.v3 = { done: { id: true }, stars: { id: 1-3 }, cur: level id, moves: [column taps], hints: n,
// tray: 3, speed: 1|2 }. tray 3 = the column queue (v1.302.0): a tap is a column whose front card was taken; taps
// saved on an older tray mean other cells, so they drop and that level restarts (clears and stars stay).
// speed is the ant animation's 1x/2x setting (v1.301.0); the rules never wait on it.
// gen is a random/daily game in play: { kind, seed, date, moves, hints }. It is separate from the 24 campaign
// levels: generated wins never mark a campaign level done. Same seed + same fixed levels always rebuilds the level.
// A level is open when it is cleared, or its World is open and it is the World's first level or the level before it
// is cleared. World 1 is always open; World N+1 opens once 4 levels of World N are cleared; a World with a cleared
// level in it stays open (nobody is locked out of a level they beat).
(function (root) {
  'use strict';
  var R = {};
  R.TRAY = 3; R.KEY = 'og.pippicnic.v3'; R.V2 = 'og.pippicnic.v2'; R.V1 = 'og.pippicnic.v1';
  R.WORLDS = [
    { id: 1, name: 'Meadow', blurb: 'Learn the column queue' },
    { id: 2, name: 'Beach', blurb: 'Ice' },
    { id: 3, name: 'Forest', blurb: 'Locks, keys and linked pairs' },
    { id: 4, name: 'Night picnic', blurb: 'Spare slots and everything' }
  ];
  R.NEED = 4;   // levels of a World to clear to open the next

  R.levelsOf = function (levels, w) { return levels.filter(function (L) { return L.world === w; }); };
  R.clearedIn = function (sv, levels, w) { return R.levelsOf(levels, w).filter(function (L) { return sv.done[L.id]; }).length; };
  R.starsIn = function (sv, levels, w) { return R.levelsOf(levels, w).reduce(function (n, L) { return n + (sv.stars[L.id] || 0); }, 0); };
  R.worldOpen = function (sv, levels, w) {
    if (w <= 1) return true;
    return R.clearedIn(sv, levels, w) > 0 || R.clearedIn(sv, levels, w - 1) >= R.NEED;
  };
  R.levelOpen = function (sv, levels, id) {
    var L = levels[id - 1];
    if (!L) return false;
    if (sv.done[id]) return true;
    if (!R.worldOpen(sv, levels, L.world)) return false;
    var first = R.levelsOf(levels, L.world)[0];
    return first.id === id || !!sv.done[id - 1];
  };
  // Stars for a clear: 3 with no Hint, 2 with 1-2 Hints, 1 with more.
  R.stars = function (hints) { return hints <= 0 ? 3 : hints <= 2 ? 2 : 1; };
  // The level to show on load: the saved one when open, else the highest open level.
  R.pickCur = function (sv, levels) {
    if (sv.cur && R.levelOpen(sv, levels, sv.cur)) return sv.cur;
    for (var i = levels.length; i >= 1; i--) if (R.levelOpen(sv, levels, i) && !sv.done[i]) return i;
    return 1;
  };

  // v2 (8 levels) -> v3 places: 1-5 stay, 6 Cupcake -> 7, 7 Donut -> 13, 8 Basket -> 6.
  R.FROM_V2 = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 7, 7: 13, 8: 6 };
  // v1 (5 levels) -> v2: Ice cream, Toadstool, Cherries, Big toadstool, Cupcake.
  R.FROM_V1 = { 1: 1, 2: 2, 3: 3, 4: 5, 5: 6 };
  R.fresh = function () { return { done: {}, stars: {}, cur: 1, moves: [], hints: 0, tray: R.TRAY, speed: 1, gen: null }; };
  // An old save's cleared levels, as v3 ids, with 3 stars each (the old game had no stars). The level in play
  // restarts: old column taps mean nothing on the grid.
  R.migrate = function (o, from) {
    var s = R.fresh(), map = from === 1 ? R.FROM_V1 : R.FROM_V2;
    Object.keys((o && o.done) || {}).forEach(function (k) {
      if (!o.done[k]) return;
      var v2 = from === 1 ? map[k] : +k, id = R.FROM_V2[v2];
      if (id) { s.done[id] = true; s.stars[id] = 3; }
    });
    var cur = o && o.cur ? (from === 1 ? R.FROM_V2[R.FROM_V1[o.cur]] : R.FROM_V2[o.cur]) : 0;
    s.cur = cur || 1;
    return s;
  };
  // Read the save from a storage (localStorage or a stub): v3, else a v2 or v1 save moved over once.
  R.load = function (store, levels) {
    var get = function (k) { try { return JSON.parse(store.getItem(k)); } catch (e) { return null; } };
    var s = get(R.KEY);
    if (!s || typeof s !== 'object') {
      var o2 = get(R.V2), o1 = o2 ? null : get(R.V1);
      s = o2 && typeof o2 === 'object' ? R.migrate(o2, 2) : o1 && typeof o1 === 'object' ? R.migrate(o1, 1) : R.fresh();
      try { store.setItem(R.KEY, JSON.stringify(s)); } catch (e) { /* not saved */ }
    }
    var out = R.fresh();
    Object.keys(s.done || {}).forEach(function (k) { if (s.done[k] && levels[k - 1]) out.done[k] = true; });
    Object.keys(s.stars || {}).forEach(function (k) { var n = s.stars[k] | 0; if (n >= 1 && n <= 3 && levels[k - 1]) out.stars[k] = n; });
    Object.keys(out.done).forEach(function (k) { if (!out.stars[k]) out.stars[k] = 1; });
    out.cur = s.cur | 0; out.cur = R.pickCur(out, levels);
    var same = s.cur === out.cur && s.tray === R.TRAY;
    out.moves = same && Array.isArray(s.moves) ? s.moves.filter(function (m) { return typeof m === 'number'; }) : [];
    out.hints = same ? s.hints | 0 : 0;
    out.speed = s.speed === 2 ? 2 : 1;
    var g = s.gen;
    out.gen = same && g && typeof g === 'object' && (g.kind === 'random' || g.kind === 'daily') &&
      typeof g.seed === 'number' && isFinite(g.seed)
      ? { kind: g.kind, seed: g.seed >>> 0, date: /^\d{8}$/.test(g.date || '') ? g.date : null,
          moves: Array.isArray(g.moves) ? g.moves.filter(function (m) { return typeof m === 'number'; }) : [], hints: g.hints | 0 }
      : null;
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.PicnicProgress = R;
})(typeof window !== 'undefined' ? window : globalThis);
