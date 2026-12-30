// Spot the Difference look: Flat with Black. Outline-free mid-tone fills anchored by big solid black
// shapes, thin black detail lines, a thin black line round light shapes, a soft ground shadow.
// Ideas (not code) from illustration-flat-with-black in MengTo/Skills (MIT).
(function (root) {
  'use strict';
  var LIGHT = { white: 1, cream: 1, p: 1, woodl: 1, metal: 1, l: 1 };
  root.SpotDiffLookKit.add('fb', {
    outline: function (c) { return LIGHT[c] ? 1 : 0; }, bare: 1.6, lineW: 1.25, ground: 1,
    bgOutline: 0, bgLine: '#15202f', bgLineW: 0.8,
    eyes: function (S, cx, cy, r) { var d = Math.max(1.5, r * 0.36); S.dot(cx - r * 0.8, cy, d); S.dot(cx + r * 0.8, cy, d); }
  });
})(this);
