// Spot the Difference: the kit for the new looks (Flat, Outlined Cartoon, Bold Pop, Line Interior, Flat
// with Black). It gives the draw functions in spotdiff-art.js and art/*.js the same calls as the Ink
// Sketch kit (fill, poly, ell, line, curve, dot, shade, shadeEll, eyes), but draws clean SVG (no Rough.js)
// with the look's own colours written in (spotdiff-looks.js), so these pictures stay light in dark mode.
// Each look's line and fill rules are in looks/<id>.js (SpotDiffLookKit.add).
(function (root) {
  'use strict';
  var LK = root.SpotDiffLooks, RULES = {};
  function n1(v) { return (Math.round(v * 10) / 10).toString(); }
  function polyD(pts) { return 'M' + pts.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join('L') + 'Z'; }
  function lineD(pts) { return 'M' + pts.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join('L'); }
  // A smooth curve through the points (Catmull-Rom as cubic Beziers).
  function curveD(pts) {
    if (pts.length < 3) return lineD(pts);
    var d = 'M' + n1(pts[0][0]) + ' ' + n1(pts[0][1]);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += 'C' + n1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + n1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
        n1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + n1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + n1(p2[0]) + ' ' + n1(p2[1]);
    }
    return d;
  }
  // Hatch lines at 45 degrees inside a polygon (even-odd crossings, so any outline works).
  function hatchD(pts, gap) {
    var xs = pts.map(function (p) { return p[0] + p[1]; }), lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs), d = '';
    for (var c = lo + gap / 2; c < hi; c += gap) {   // the line x + y = c, param x
      var hits = [];
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i], b = pts[(i + 1) % pts.length], fa = a[0] + a[1] - c, fb = b[0] + b[1] - c;
        if ((fa < 0) !== (fb < 0)) { var t = fa / (fa - fb); hits.push(a[0] + (b[0] - a[0]) * t); }
      }
      hits.sort(function (p, q) { return p - q; });
      for (var j = 0; j + 1 < hits.length; j += 2) d += 'M' + n1(hits[j]) + ' ' + n1(c - hits[j]) + 'L' + n1(hits[j + 1]) + ' ' + n1(c - hits[j + 1]);
    }
    return d;
  }
  function ellPts(cx, cy, w, h, k) { var p = []; for (var i = 0; i < k; i++) { var a = i * 2 * Math.PI / k; p.push([cx + w / 2 * Math.cos(a), cy + h / 2 * Math.sin(a)]); } return p; }
  var LIGHT = { white: 1, cream: 1, p: 1, woodl: 1, metal: 1, wall: 1, tile: 1, sky: 1, sand: 1, l: 1 };

  // Kit(look, seed, s, bg): s = the object's scale (line widths stay the same on screen); bg: a backdrop.
  function Kit(look, seed, s, bg) {
    var L = LK.LOOKS[look], hex = L.hex, r = RULES[look], out = [];
    var K = hex.K, bgLine = r.bgLine || K;
    function col(c) { return hex[c] || hex.white; }
    function wd(w) { return n1(w / s); }
    function push(tag) { out.push(tag); }
    // One filled shape in this look: its outline (or none) and, in Bold Pop, a solid extrusion first.
    function shape(d, c, ellAttrs) {
      var f = c ? col(c) : 'none', ol = bg ? r.bgOutline : r.outline, w = 0;
      if (ol) w = typeof ol === 'function' ? ol(c) : ol;
      if (!c && !w) w = r.bare || 1.4;   // a shape with no colour is a line in every look
      var stroke = w ? ' stroke="' + (bg ? bgLine : K) + '" stroke-width="' + wd(w) + '"' : '';
      var el = ellAttrs ? function (extra) { return '<ellipse ' + ellAttrs + extra + '/>'; } : function (extra) { return '<path d="' + d + '"' + extra + '/>'; };
      if (r.extrude && !bg && c) {
        var e = r.extrude / s;
        push('<g transform="translate(' + n1(e) + ' ' + n1(e) + ')">' + el(' fill="' + K + '" stroke="' + K + '" stroke-width="' + wd(w || 2) + '"') + '</g>');
      }
      push(el(' fill="' + f + '"' + stroke));
    }
    function stroke(d, w, c) { push('<path d="' + d + '" fill="none" stroke="' + (c || (bg ? bgLine : K)) + '" stroke-width="' + wd(w) + '"/>'); }
    function lw(w) { return (bg ? r.bgLineW || r.lineW : r.lineW) * (w || 1); }
    var S = {
      fill: function (pts, c) { push('<path d="' + polyD(pts) + '" fill="' + col(c) + '"/>'); },
      poly: function (pts, c) { shape(polyD(pts), c); if (c && r.fold && !bg) r.fold(S, pts, c); },
      ell: function (cx, cy, w, h, c) {
        shape(null, c, 'cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(Math.abs(w) / 2) + '" ry="' + n1(Math.abs(h) / 2) + '"');
        if (c && r.shine && !bg && Math.min(w, h) >= 12 && !LIGHT[c]) {   // a short white shine, upper left
          var a0 = 200 * Math.PI / 180, a1 = 245 * Math.PI / 180, k = 0.66, p = [];
          for (var i = 0; i <= 4; i++) { var a = a0 + (a1 - a0) * i / 4; p.push([cx + w / 2 * k * Math.cos(a), cy + h / 2 * k * Math.sin(a)]); }
          stroke(curveD(p), r.shine, '#ffffff');
        }
      },
      line: function (pts, w) { stroke(lineD(pts), lw(w)); },
      curve: function (pts, w) { stroke(curveD(pts), lw(w)); },
      dot: function (cx, cy, rr, c) { push('<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(rr) + '" fill="' + (c ? col(c) : K) + '"/>'); },
      shade: function (pts) {
        if (r.shade === 'hatch') stroke(hatchD(pts, 3.4 / s), 1.1);
        else if (r.shade === 'tone') push('<path d="' + polyD(pts) + '" fill="' + K + '" fill-opacity=".14"/>');
      },
      shadeEll: function (cx, cy, w, h) {
        if (r.shade === 'hatch') stroke(hatchD(ellPts(cx, cy, w, h, 16), 3.2 / s), 1);
        else if (r.ground) push('<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(w / 2) + '" ry="' + n1(h / 2) + '" fill="' + K + '" fill-opacity=".12"/>');
      },
      eyes: function (cx, cy, rr) { r.eyes(S, cx, cy, rr, K); },
      stroke: stroke, raw: push, s: s, K: K
    };
    S.end = function () { return out.join(''); };
    return S;
  }
  // rules: outline (px or fn(colour) -> px, 0 = none), bare (line for a no-colour shape), lineW, extrude,
  // shade ('hatch' | 'tone' | none), ground (soft ground shadow), shine (white shine width), fold(S, pts, c),
  // eyes(S, cx, cy, r, K), bgOutline, bgLine, bgLineW, paper (the picture's background colour).
  function add(id, rules) { RULES[id] = rules; }
  var LookKit = { Kit: Kit, add: add, RULES: RULES, polyD: polyD, curveD: curveD, hatchD: hatchD };
  if (typeof module !== 'undefined' && module.exports) module.exports = LookKit;
  else root.SpotDiffLookKit = LookKit;
})(this);
