// Spot the Difference look: Bold Pop. A thick navy outline on every shape, a solid navy extrusion
// stepped down-right, loud flat colours, navy hatching for shade, navy oval eyes.
// Ideas (not code) from illustration-bold-pop in MengTo/Skills (MIT).
(function (root) {
  'use strict';
  root.SpotDiffLookKit.add('bp', {
    outline: 2.4, lineW: 1.8, extrude: 2.4, shade: 'hatch',
    bgOutline: 1.4, bgLine: '#7d7ff7', bgLineW: 1.1,
    eyes: function (S, cx, cy, r, K) {
      S.raw('<ellipse cx="' + (cx - r * 0.8).toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="' + Math.max(1.3, r * 0.34).toFixed(1) + '" ry="' + Math.max(1.8, r * 0.48).toFixed(1) + '" fill="' + K + '"/>');
      S.raw('<ellipse cx="' + (cx + r * 0.8).toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="' + Math.max(1.3, r * 0.34).toFixed(1) + '" ry="' + Math.max(1.8, r * 0.48).toFixed(1) + '" fill="' + K + '"/>');
    }
  });
})(this);
