// Pip Picnic random and daily levels. Pure logic, loaded after logic/grid.js and logic/picnic.js.
// A generated level uses one of the 24 pictures and its slots, takes that level's winning card order, and deals
// it again through the shared column dealer (PicnicGrid.deal). The dealer keeps each column in winning order, so
// the returned line always wins; the solver still checks every level before it is returned. Ice, locks, linked
// pairs and spare-slot blankets come from the base level and are placed by the same dealer as the fixed levels.
// Random: a fresh seed. Daily: an FNV-1a hash of the local calendar date + 'PICNIC', the same for everyone that
// day and offline (the repo's daily-seed convention). Nothing here uses the network or Math.random once seeded.
(function (root) {
  'use strict';
  var P = root.Picnic || (typeof require === 'function' ? require('./picnic.js') : null);
  var G = root.PicnicGrid || (typeof require === 'function' ? require('./grid.js') : null);
  var D = {};
  var MAX_TRIES = 64, SOLVE_BUDGET = 20000;
  // Some pictures ask for two locks (or two ice + lock + blanket) on four fronts, so the full-part deal can need
  // more than a dozen tries. Keep trying the full parts, then relax to no lock, then no ice. Every returned level
  // still has the base picture, slots and tile multiset; the parts are the only thing a fallback can drop.
  function partsFor(parts, attempt) {
    if (attempt < 24) return parts;
    if (attempt < 48) return { ice: parts.ice, lock: 0, pair: parts.pair, extra: parts.extra };
    return { ice: 0, lock: 0, pair: parts.pair, extra: parts.extra };
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // Local calendar date YYYYMMDD, like Latin.dateKey and the other daily games.
  D.dateKey = function (date) {
    var d = date || new Date();
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  };
  // Same date -> same seed for every player that day. A different game salt from the other titles.
  D.dailySeed = function (date) {
    var s = D.dateKey(date) + 'PICNIC', h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return h >>> 0;
  };
  D.randomSeed = function () {
    var a = new Uint32Array(1);
    if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(a);
    else a[0] = Math.floor(Math.random() * 4294967296);
    return a[0] >>> 0;
  };
  function mix(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function partsOf(base) {
    var gr = G.parse(base.tray), p = { ice: 0, lock: 0, pair: 0, extra: 0 };
    gr.cards.forEach(function (c) {
      if (!c) return;
      if (c.x) p.extra++;
      else if (c.tiles.length > 1) p.pair++;
      if (c.ice) p.ice++;
      if (c.lock) p.lock++;
    });
    return p;
  }
  // The base level's winning cards, in tap order, with the tray marks taken off: the dealer puts them back.
  function winningCards(base) {
    var s = P.start(base), out = [];
    for (var k = 0; k < base.line.length; k++) {
      var t = P.tileAt(s, base.line[k]);
      if (!t) return null;
      out.push(t.x ? { x: true } : { t: t.tiles.map(function (u) { return [u.c, u.n]; }) });
      var r = P.pick(s, base.line[k]);
      if (!r.ok) return null;
      s = r.state;
    }
    return P.won(s) ? out : null;
  }

  // seed: unsigned 32-bit; levels: the fixed level list. Returns a level or null. kind: 'random' | 'daily'.
  // opts.date: the daily's YYYYMMDD (shown by the UI). A different deal is tried for each derived seed when the
  // dealer cannot place the parts or the solver does not prove a win; the same seed always walks the same tries.
  D.generate = function (seed, levels, kind, opts) {
    if (!P || !G || !levels || !levels.length) return null;
    seed = seed >>> 0; opts = opts || {};
    var pickBase = mix((seed ^ 0xA53A9E1D) >>> 0), base = levels[Math.floor(pickBase() * levels.length)];
    var seq = winningCards(base), parts = partsOf(base), wanted = kind === 'daily' ? 'daily' : 'random';
    if (!seq) return null;
    for (var attempt = 0; attempt < MAX_TRIES; attempt++) {
      var use = (seed + Math.imul(attempt, 0x9E3779B9)) >>> 0, r = mix(use);
      var useParts = partsFor(parts, attempt);
      var dl = G.deal({ slots: base.slots, parts: useParts }, seq, r);
      if (!dl) continue;
      var L = { id: base.id, world: base.world, name: base.name, slots: base.slots, tip: base.tip, pal: base.pal,
        rows: base.rows, tray: { cols: dl.cols }, line: dl.line };
      if (P.check(L).length) continue;
      if (!P.won(P.replay(L, L.line))) continue;             // the dealer's construction check
      var solved = P.solve(L, SOLVE_BUDGET);                 // and the independent solver check
      if (!solved.wins) continue;
      L.gen = { kind: wanted, seed: seed, base: base.id, date: opts.date || null, tries: attempt + 1, states: solved.states };
      return L;
    }
    return null;
  };
  D.daily = function (date, levels) { var key = D.dateKey(date); return D.generate(D.dailySeed(date), levels, 'daily', { date: key }); };
  D.random = function (levels, seed) { return D.generate(seed == null ? D.randomSeed() : seed, levels, 'random'); };

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.PicnicGenerate = D;
})(typeof window !== 'undefined' ? window : globalThis);