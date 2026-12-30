// Spot the Difference look: Outlined Cartoon. A warm near-black outline on every flat fill (2.3 px),
// thinner detail lines, white shine dashes, big white eyes with a pupil and a glint, small shade bands.
// Ideas (not code) from illustration-outlined-cartoon in MengTo/Skills (MIT).
(function (root) {
  'use strict';
  root.SpotDiffLookKit.add('oc', {
    outline: 2.3, lineW: 1.6, shine: 1.9, shade: 'tone',
    bgOutline: 1.3, bgLineW: 1,
    eyes: function (S, cx, cy, r) {
      [[cx - r * 0.85, cy], [cx + r * 0.85, cy - r * 0.08]].forEach(function (p) {
        S.ell(p[0], p[1], r * 1.7, r * 1.95, 'white');
        S.dot(p[0] + r * 0.12, p[1] + r * 0.2, r * 0.48);
        S.dot(p[0] + r * 0.3, p[1] + r * 0.02, r * 0.16, 'white');
      });
    }
  });
})(this);
