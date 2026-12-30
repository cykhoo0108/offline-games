// Spot the Difference look: Flat. No outline on coloured shapes, a thin navy line round light ones,
// navy hairlines for details, a short white shine on round colour shapes, no shadows.
// Ideas (not code) from illustration-flat in MengTo/Skills (MIT).
(function (root) {
  'use strict';
  var LIGHT = { white: 1, cream: 1, p: 1, woodl: 1, metal: 1, l: 1 };
  root.SpotDiffLookKit.add('fl', {
    outline: function (c) { return LIGHT[c] ? 1.1 : 0; }, bare: 1.5, lineW: 1.35, shine: 1.4,
    bgOutline: 0, bgLine: '#c9c4ea', bgLineW: 1.1,
    eyes: function (S, cx, cy, r) { var d = Math.max(1.5, r * 0.34); S.dot(cx - r * 0.8, cy, d); S.dot(cx + r * 0.8, cy, d); }
  });
})(this);
