// Pip Swap Dust Sheets (v1.264.0, offline-apps-design/new-ideas/swap-layouts/BUILD.md). Rules only; runs in the page
// (before pipswap.js, waiting in window.PSTypes) and in Node. def.sheets: [[r, c], ...].
// A dust sheet hides what is under it (a button, a trunk, lint). Under a sheet nothing can be swapped, matched or hit,
// and nothing falls through it (ps-fall.js: solid; the squares under it fill by slides). A match next to a sheet, or
// any blast on it, lifts it for good; that hit does nothing else, so a trunk under it opens on a later hit.
// Goal { t: 'sheet' }: lift every sheet (counted from the level). S.sheet: one number a square, 1 a sheet.
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N;
    E.GOAL_NAMES.sheet = 'Sheets';
    HK.start.push(function (S, def) {
      if (!def.sheets) return;
      S.sheet = []; for (var i = 0; i < N * N; i++) S.sheet.push(0);
      def.sheets.forEach(function (q) { if (S.mask[q[0] * N + q[1]]) S.sheet[q[0] * N + q[1]] = 1; });
      var g = E.goalOf(S, 'sheet'); if (g) g.n = S.sheet.filter(Boolean).length;
    });
    function lift(S, i, ev) { S.sheet[i] = 0; (ev.sheet = ev.sheet || []).push(i); }
    HK.canSwap.push(function (S, a, b) { if (S.sheet && (S.sheet[a] || S.sheet[b])) return false; });
    HK.cover.push(function (S, i, ev) { if (!S.sheet || !S.sheet[i]) return undefined; lift(S, i, ev); return true; });
    HK.coverNear.push(function (S, j, ev) { if (S.sheet && S.sheet[j]) lift(S, j, ev); });
    HK.count.push(function (S, ev, g) { if (g.t === 'sheet' && ev.sheet) g.got += ev.sheet.length; });
    HK.clone.push(function (S, C) { if (S.sheet) C.sheet = S.sheet.slice(); });
    HK.snap.push(function (S, o) { if (S.sheet) o.sheet = S.sheet.slice(); });
    // the bot: a lifted sheet is worth a little, more with a sheet goal or a trunk under it
    HK.value.push(function (S, ev) {
      if (!ev.sheet) return 0;
      var g = E.goalOf(S, 'sheet'), v = 0;
      ev.sheet.forEach(function (i) { v += (g && g.got < g.n ? 4 : 2) + (S.trunk && S.trunk[i] ? 3 : 0); });
      return v;
    });
    E.sheets = function (S) { return S.sheet ? S.sheet.filter(Boolean).length : 0; };
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
