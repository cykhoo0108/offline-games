// Pip Swap boards that turn (v1.264.0, offline-apps-design/new-ideas/swap-layouts/BUILD.md). Rules only; runs in the page
// (before pipswap.js, waiting in window.PSTypes) and in Node.
// The Turntable, def.spin: { every: 3 }: after every 3rd move the whole tin turns a quarter to the right, (r, c) to
// (c, 7 - r), with everything on it: buttons, felt, lint, mildew, trunks, cloth, sheets. Down stays down, so new
// buttons still drop from the top. The board's shape must look the same after a turn (a test checks it). Lines the
// turn makes clear like a chain. S.spin: { every, n: turns so far }.
// The Bobbin Core, def.core: { at: [r, c], n: 3, every: 1 }: after every move the n x n block from (r, c) turns a
// quarter to the right with its buttons, knots, lint and mildew; felt and cloth under it stay put. A thread path
// through the core is its stitch: the thread runs on into a core square only while the stitch lies flat (an even
// number of turns), E.threadWait. S.core: { r, c, n, every, turns }.
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N, ALL = ['p', 'felt', 'lint', 'mold', 'lid', 'trunk', 'dye', 'sheet'], PIECES = ['p', 'lint', 'mold', 'trunk', 'sheet'];
    // move every layer named in keys: the thing at i goes to to[i] (squares left out of to stay)
    function permute(S, to, keys) {
      keys.forEach(function (k) {
        var a = S[k]; if (!Array.isArray(a) || a.length !== N * N) return;
        var b = a.slice();
        for (var i = 0; i < N * N; i++) if (to[i] >= 0) b[to[i]] = a[i];
        S[k] = b;
      });
    }
    function quarter() { var to = []; for (var i = 0; i < N * N; i++) { var r = Math.floor(i / N), c = i % N; to.push(c * N + (N - 1 - r)); } return to; }
    var Q = quarter();
    function coreTo(C) {
      var to = [], i; for (i = 0; i < N * N; i++) to.push(-1);
      for (var r = 0; r < C.n; r++) for (var c = 0; c < C.n; c++) to[(C.r + r) * N + C.c + c] = (C.r + c) * N + C.c + (C.n - 1 - r);
      return to;
    }
    function inCore(C, i) { var r = Math.floor(i / N), c = i % N; return r >= C.r && r < C.r + C.n && c >= C.c && c < C.c + C.n; }
    HK.start.push(function (S, def) {
      if (def.spin) S.spin = { every: def.spin.every || 3, n: 0 };
      if (def.core) S.core = { r: def.core.at[0], c: def.core.at[1], n: def.core.n || 3, every: def.core.every || 1, turns: 0 };
    });
    function spin(S) { permute(S, Q, ALL); S.spin.n++; }
    function coreTurn(S) { permute(S, coreTo(S.core), PIECES); S.core.turns++; }
    HK.afterMove.push(function (S, steps) {
      if (S.over || E.met(S)) return;
      if (S.spin && S.used % S.spin.every === 0) {
        spin(S);
        steps.push(E.withBoard(S, { type: 'spin', n: S.spin.n }));
        E.settle(S, steps); E.resolve(S, steps, 2, [], null);
      }
      if (S.core && S.used % S.core.every === 0 && !E.met(S)) {
        var cells = []; for (var i = 0; i < N * N; i++) if (inCore(S.core, i)) cells.push(i);
        coreTurn(S);
        steps.push(E.withBoard(S, { type: 'core', cells: cells, turns: S.core.turns }));
        E.settle(S, steps); E.resolve(S, steps, 2, [], null);
      }
    });
    HK.snap.push(function (S, o) { if (S.core) o.core = S.core.turns; if (S.spin) o.spin = S.spin.n; });
    E.threadWait = function (S, i) { return !!(S.core && S.core.turns % 2 && inCore(S.core, i)); };
    E.spinIn = function (S) { return S.spin ? S.spin.every - S.used % S.spin.every : 0; };
    E.inCore = function (S, i) { return !!S.core && inCore(S.core, i); };
    E.spinMap = Q; E.coreTo = coreTo; E.permute = permute;
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
