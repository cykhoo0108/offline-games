// Spot the Difference look: Line Interior. One thin indigo outline (1.3 px) round every shape, mostly
// white fills with flat accents, thin detail lines, pale lilac backdrop lines, no shading.
// Ideas (not code) from illustration-line-interior in MengTo/Skills (MIT).
(function (root) {
  'use strict';
  root.SpotDiffLookKit.add('li', {
    outline: 1.3, lineW: 1.05,
    bgOutline: 1.1, bgLine: '#cfc9e0', bgLineW: 1,
    eyes: function (S, cx, cy, r) { var d = Math.max(1.2, r * 0.26); S.dot(cx - r * 0.8, cy, d); S.dot(cx + r * 0.8, cy, d); }
  });
})(this);
