// Pip Swap The Tape Feed (v1.264.0, offline-apps-design/new-ideas/swap-layouts/BUILD.md). Rules only; runs in the page
// (before pipswap.js, waiting in window.PSTypes) and in Node. def.tape: { row: r, every: 1 }.
// After every move the tape row slides one square right, like a belt that does not loop: what rides off the right end
// goes to the shears and is cut (it counts as cleared: its colour, a knot cut for each knot on it, a bobbin cut free,
// a thimble out), and a new button comes in on the left. Felt and cloth stay put under the tape; a square of lint on
// it stays and the rest slide past. Lines the slide makes clear like a chain. S.tape: { cells: [i...], every }.
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N;
    HK.start.push(function (S, def) {
      if (!def.tape) return;
      var cells = []; for (var c = 0; c < N; c++) cells.push(def.tape.row * N + c);
      S.tape = { cells: cells, every: def.tape.every || 1 };
    });
    function slide(S) {
      var live = S.tape.cells.filter(function (i) { return S.mask[i] && !S.lint[i] && !E.hid(S, i) && !E.fixed(S.p[i]); });
      if (live.length < 2) return null;
      var last = live[live.length - 1], v = S.p[last];
      var ev = { type: 'tape', moves: [], cut: v >= 0 ? last : -1, v: v, cleared: [], fired: [], knots: [], felt: [], lint: [], mold: [], made: [], bob: 0, gain: 0, kinds: [0, 0, 0, 0, 0, 0] };
      if (v >= 0) {
        if (E.isThimble(v)) { S.thOut++; var g = E.goalOf(S, 'thimble'); if (g) g.got++; }
        else {
          if (E.knotted(v)) { ev.knots.push(last); if (v & E.KNOT2) ev.knots.push(last); }
          if (E.bob(v)) ev.bob = 1;
          var k = E.kind(v); if (k >= 0) ev.kinds[k]++;
          ev.gain = 20;
        }
      }
      for (var j = live.length - 1; j > 0; j--) { S.p[live[j]] = S.p[live[j - 1]]; if (S.p[live[j]] >= 0) ev.moves.push([live[j - 1], live[j]]); }
      S.p[live[0]] = E.spawn(S, false);
      ev.inAt = live[0]; ev.inV = S.p[live[0]];
      E.count(S, ev);
      return ev;
    }
    HK.afterMove.push(function (S, steps) {
      if (!S.tape || S.over || E.met(S) || S.used % S.tape.every) return;
      var ev = slide(S); if (!ev) return;
      steps.push(E.withBoard(S, ev));
      E.settle(S, steps); E.resolve(S, steps, 2, [], null);
    });
    E.tapeSlide = slide;
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
