// Pip Swap trunks (v1.236.0, World 8 The Attic Trunk; offline-apps-design/linked-games/phase7-2/attic/NOTES.md). Rules
// only; runs in the page (before pipswap.js, waiting in window.PSTypes) and in Node.
// A trunk: '0'-'5' in a level's rows, latched with that kind's colour (0 red ... 5 brown). It fills its square like lint
// (nothing falls through it; the squares under it fill by a slide). It opens when a match of ITS colour clears a square
// next to it, or when any blast (Zip, Snap, Spool, combo) hits it. A match of another colour next to it does nothing.
// Open, it is gone and its square fills. Goal { t: 'trunk' }: open every trunk (counted from the rows).
// S.trunk: one number a square, 0 none, k + 1 a shut trunk of kind k. Under the hood a shut trunk is 1 layer of lint
// (S.lint[i] = 1), so falls, fills, lids and thread paths treat it as lint; a 'lint' goal never counts it.
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N;
    E.GOAL_NAMES.trunk = 'Trunks';
    HK.start.push(function (S, def) {
      if (!def.rows.some(function (r) { return /[0-5]/.test(r); })) return;
      S.trunk = [];
      def.rows.forEach(function (row, r) {
        for (var c = 0; c < N; c++) {
          var ch = row[c], k = ch >= '0' && ch <= '5' ? +ch : -1;
          S.trunk.push(k >= 0 ? k + 1 : 0);
          if (k >= 0) S.lint[r * N + c] = 1;
        }
      });
      var g = E.goalOf(S, 'trunk'); if (g) g.n = S.trunk.filter(function (x) { return x; }).length;
    });
    // a match next to a shut trunk opens it only when it is the trunk's colour
    HK.near.push(function (S, j, v) {
      if (!S.trunk || !S.trunk[j]) return undefined;
      return E.kind(v) === S.trunk[j] - 1;
    });
    // the layer taken was a trunk: it opens (blasts reach here straight, matches through near above)
    HK.lint.push(function (S, i, ev) {
      if (!S.trunk || !S.trunk[i]) return undefined;
      if (!S.lint[i]) { (ev.trunk = ev.trunk || []).push(i); (ev.trunkK = ev.trunkK || []).push(S.trunk[i] - 1); S.trunk[i] = 0; }
      return true;
    });
    HK.count.push(function (S, ev, g) { if (g.t === 'trunk' && ev.trunk) g.got += ev.trunk.length; });
    HK.clone.push(function (S, C) { if (S.trunk) C.trunk = S.trunk.slice(); });
    HK.snap.push(function (S, o) { if (S.trunk) o.trunk = S.trunk.slice(); });
    // the bot: an open trunk is worth about a lint layer more than a plain clear
    HK.value.push(function (S, ev) {
      if (!ev.trunk) return 0;
      var g = E.goalOf(S, 'trunk');
      return g && g.got < g.n ? 9 * ev.trunk.length : 1;
    });
    // the shut trunks of a game, as [square, kind]
    E.trunks = function (S) { var out = []; if (S.trunk) S.trunk.forEach(function (x, i) { if (x) out.push([i, x - 1]); }); return out; };
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
