// Pip Swap The Sleeve (v1.264.0, offline-apps-design/new-ideas/swap-layouts/BUILD.md). Rules only; runs in the page
// (before pipswap.js, waiting in window.PSTypes) and in Node. def.wrap: 1.
// The board is a tube: column 8 and column 1 are side by side (pipswap.js nbrs, adjacent and legalMoves read S.wrap).
// A swap can go across the join, a line can run round it (columns 7, 8, 1), lint next to a match across it loses a layer,
// and a needle can step off one side and in at the other. Blasts do not wrap: a Snap is still its own 3 x 3. S.wrap: 1.
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N;
    HK.start.push(function (S, def) { if (def.wrap) S.wrap = 1; });
    function kat(S, r, c) { var i = r * N + c; return S.mask[i] && !E.hid(S, i) ? E.kind(S.p[i]) : -1; }
    // the lines through the join: one row at a time, a run that goes from the right end round to the left end
    HK.runs.push(function (S, out) {
      if (!S.wrap) return undefined;
      for (var r = 0; r < N; r++) {
        var k = kat(S, r, N - 1);
        if (k < 0 || kat(S, r, 0) !== k) continue;
        var a = N - 1, b = 0;
        while (a > 0 && kat(S, r, a - 1) === k) a--;
        if (a === 0) continue;   // the whole row is one kind: the plain line already has it
        while (b + 1 < a && kat(S, r, b + 1) === k) b++;
        var cells = [], c;
        for (c = a; c < N; c++) cells.push(r * N + c);
        for (c = 0; c <= b; c++) cells.push(r * N + c);
        if (cells.length < 3) continue;
        out = out.filter(function (x) { return !(x.h && Math.floor(x.cells[0] / N) === r && x.cells.some(function (i) { return i % N === 0 || i % N === N - 1; })); });
        out.push({ h: 1, cells: cells, wrap: 1 });
      }
      return out;
    });
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
