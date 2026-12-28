// Chinese chess, Lantern River board scenery (v1.239.0, Linked games Phase 8, the Lantern Week look; a Collection look).
// The river band glows warm gold and three paper lanterns float on it, clear of the river words and the points. Our own
// SVG in the board's 0 0 90 100 space (points at 5+10c, 5+10r; the river is y 45-55); xiangqi-looks.css colours it (day,
// and night in the dark theme) and shows it only on .xq.bd-lantern. Looks only.
(function (root) {
  'use strict';
  function lantern(x) {
    return '<g class="ll-l" transform="translate(' + x + ' 50)"><circle class="ll-glow" r="4.2"/><path class="ll-str" d="M0,-3.9v1"/>' +
      '<rect class="ll-cap" x="-1.1" y="-3" width="2.2" height=".7" rx=".2"/><ellipse class="ll-b" rx="2.3" ry="2.5"/>' +
      '<path class="ll-rib" d="M-1.1,-2.3q-.6,2.3 0,4.6M1.1,-2.3q.6,2.3 0,4.6"/><rect class="ll-cap" x="-1.1" y="2.3" width="2.2" height=".7" rx=".2"/></g>';
  }
  function svg() {
    return '<g class="lant"><rect class="ll-rv" x="5" y="45" width="80" height="10"/><rect class="ll-rv2" x="5" y="47.2" width="80" height="5.6"/>' +
      '<path class="ll-wv" d="M8,53.4q3,-1 6,0t6,0M38,47q3,-1 6,0t6,0M70,53.4q3,-1 6,0t6,0"/>' + lantern(9.6) + lantern(45) + lantern(80.4) + '</g>';
  }
  root.XQLantern = { svg: svg };
})(typeof window !== 'undefined' ? window : globalThis);
