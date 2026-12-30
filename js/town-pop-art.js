// Pip Town buildings and sky in the Bold Pop look (v1.286.0, offline-apps-design/new-ideas/art-restyle/pip-town/
// DESIGN.md; style ideas from MengTo/Skills illustration-bold-pop, MIT, no code or images). Inline SVG strings only, no
// rules. Every shape wears one thick navy line and sits on a solid navy block stepped down-right; flat bright fills;
// navy hatching on the right (shade) band. No ids, patterns or clip paths: the hatch is cut to each shape here, so 40
// buildings on one page never share an id. Light only (Pip Town is art-led). Adds to OGTownArt (js/town-art.js, loaded
// first); the Town page and the Home card load it. A building is 80 x 112 (y -16 to 96) with the ground at y 88.
//   OGTownArt.building(kind, stage 0-3, { ink, roof, glyph, ready })   OGTownArt.SKY   OGTownArt.colours(i, glyph)
(function (root) {
  'use strict';
  var A = root.OGTownArt || (typeof require === 'function' ? require('./town-art.js') : null);
  if (!A) return;
  var N = '#1f1c4d', WH = '#ffffff', CR = '#fff4d8', LEM = '#ffe36e', AQ = '#4fe3ec', PK = '#ff5fa8', LIME = '#b9f14d', OR = '#ffb547';
  var OW = 2, J = ' stroke-linejoin="round" stroke-linecap="round"';
  function f(n) { return Math.round(n * 10) / 10; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function R(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function D(pts) { return 'M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L') + 'z'; }
  // The navy block behind a shape: copies stepped 1 unit down-right, n deep.
  function ext(d, n) {
    var s = '<g fill="' + N + '" stroke="' + N + '" stroke-width="' + OW + '"' + J + '>';
    for (var i = 1; i <= n; i++) s += '<path transform="translate(' + i + ' ' + i + ')" d="' + d + '"/>';
    return s + '</g>';
  }
  // Keep the part of a convex shape right of x0.
  function rightOf(pts, x0) {
    var o = [], i, a, b, t;
    for (i = 0; i < pts.length; i++) {
      a = pts[i]; b = pts[(i + 1) % pts.length];
      if (a[0] >= x0) o.push(a);
      if ((a[0] >= x0) !== (b[0] >= x0)) { t = (x0 - a[0]) / (b[0] - a[0]); o.push([x0, a[1] + t * (b[1] - a[1])]); }
    }
    return o;
  }
  // Navy 45-degree hatch lines across a convex shape (its right band from x0), cut to its edges.
  function hatch(pts, x0, sp) {
    var P = x0 == null ? pts : rightOf(pts, x0), lo = 1e9, hi = -1e9, d = '', c, i, a, b, fa, fb, hit;
    if (P.length < 3) return '';
    P.forEach(function (p) { lo = Math.min(lo, p[0] + p[1]); hi = Math.max(hi, p[0] + p[1]); });
    sp = sp || 4;
    for (c = Math.ceil(lo / sp) * sp; c < hi; c += sp) {
      hit = [];
      for (i = 0; i < P.length; i++) {
        a = P[i]; b = P[(i + 1) % P.length]; fa = a[0] + a[1] - c; fb = b[0] + b[1] - c;
        if (fa === 0) hit.push(a);
        else if (fa * fb < 0) hit.push([a[0] + (b[0] - a[0]) * fa / (fa - fb), a[1] + (b[1] - a[1]) * fa / (fa - fb)]);
      }
      if (hit.length >= 2) { hit.sort(function (p, q) { return p[0] - q[0]; }); d += 'M' + f(hit[0][0]) + ' ' + f(hit[0][1]) + 'L' + f(hit[hit.length - 1][0]) + ' ' + f(hit[hit.length - 1][1]); }
    }
    return d ? '<path d="' + d + '" stroke="' + N + '" stroke-width=".9" stroke-linecap="round"/>' : '';
  }
  // A block: navy step, flat fill, hatch on the right band (band: share of the width, 0 none), navy outline.
  function blk(pts, fill, depth, band) {
    var d = D(pts), x0 = 1e9, x1 = -1e9;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); });
    return (depth ? ext(d, depth) : '') + '<path d="' + d + '" fill="' + fill + '"/>' + (band ? hatch(pts, x1 - (x1 - x0) * band) : '') +
      '<path d="' + d + '" fill="none" stroke="' + N + '" stroke-width="' + OW + '"' + J + '/>';
  }
  function line(d, w, c) { return '<path d="' + d + '" fill="none" stroke="' + (c || N) + '" stroke-width="' + (w || 1.4) + '"' + J + '/>'; }
  function dotsIn(x, y, w, h, sp) { var s = '', i, j; for (i = x + sp / 2; i < x + w; i += sp) for (j = y + sp / 2; j < y + h; j += sp) s += 'M' + f(i) + ' ' + f(j) + 'h.01'; return '<path d="' + s + '" stroke="' + N + '" stroke-width="1.5" stroke-linecap="round"/>'; }
  // A window: aqua glass with a white glint, or lit lemon with a small navy cross.
  function win(x, y, w, h, lit) {
    var d = D(R(x, y, w, h));
    return '<path d="' + d + '" fill="' + (lit ? LEM : AQ) + '" stroke="' + N + '" stroke-width="1.4"' + J + '/>' +
      (lit ? line('M' + f(x + w / 2) + ' ' + y + 'v' + h + 'M' + x + ' ' + f(y + h / 2) + 'h' + w, 1, N) : line('M' + f(x + 1.6) + ' ' + f(y + h * .55) + 'l' + f(Math.min(w, h) * .4) + ' ' + f(-Math.min(w, h) * .4), 1.2, WH));
  }
  function sign(x, y, glyph, ink) {
    var g = String(glyph || '?'), d = D(R(x - 9, y - 7, 18, 13));
    return ext(d, 2) + '<path d="' + d + '" fill="' + WH + '" stroke="' + N + '" stroke-width="1.6"' + J + '/>' +
      '<text x="' + x + '" y="' + (y + 3) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="' + (g.length > 1 ? 7 : 9) + '" fill="' + ink + '">' + esc(g) + '</text>';
  }
  function door(x, y, w, h, c) {
    var d = 'M' + x + ' ' + (y + h) + 'V' + (y + w / 2) + 'a' + w / 2 + ' ' + w / 2 + ' 0 0 1 ' + w + ' 0V' + (y + h) + 'z';
    return '<path d="' + d + '" fill="' + c + '" stroke="' + N + '" stroke-width="1.8"' + J + '/>' + line('M' + f(x + w / 2) + ' ' + f(y + w / 2 + 1) + 'V' + (y + h), 1.2) +
      '<circle cx="' + f(x + w / 2 + w * .22) + '" cy="' + f(y + h * .62) + '" r="1.2" fill="' + LEM + '" stroke="' + N + '" stroke-width=".9"/>';
  }
  function tri(a, b, c) { return [a, b, c]; }
  function dome(cx, cy, rx, ry) { var p = [], i, t; for (i = 0; i <= 12; i++) { t = Math.PI - i * Math.PI / 12; p.push([cx + rx * Math.cos(t), cy - ry * Math.sin(t)]); } return p; }

  // The 8 kinds, same shapes as before. Each returns { body, top } (top: the roof point for the flag).
  var KINDS = {
    tower: function (o, lit) {
      var s = blk(R(22, 30, 36, 58), WH, 3, .25) + blk(tri([18, 32], [40, 8], [62, 32]), o.roof, 3, .3);
      for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) s += win(26 + j * 10, 36 + i * 10, 7, 6, lit && ((i + j) % 2 === 0 || i === 0));
      return { body: s + door(34, 76, 12, 12, o.roof) + sign(40, 26, o.glyph, o.ink), top: [40, 8] };
    },
    gallery: function (o, lit) {
      var s = blk(R(8, 48, 64, 40), WH, 3, .22) + blk(tri([4, 50], [40, 30], [76, 50]), o.roof, 3, .3) + blk(R(4, 48, 72, 4), o.roof, 0, 0);
      s += blk(R(26, 56, 28, 18), CR, 2, 0) + '<path d="M28 72l7-8 5 5 4-4 8 7z" fill="' + o.ink + '" stroke="' + N + '" stroke-width="1.2"' + J + '/><circle cx="47" cy="61" r="2.4" fill="' + (lit ? LEM : PK) + '" stroke="' + N + '" stroke-width="1"/>';
      s += win(12, 58, 9, 10, lit) + win(59, 58, 9, 10, lit) + door(35, 77, 10, 11, o.roof);
      return { body: s + sign(40, 42, o.glyph, o.ink), top: [40, 30] };
    },
    school: function (o, lit) {
      var s = blk(R(33, 12, 14, 16), WH, 2, .3) + blk(R(10, 46, 60, 42), WH, 3, .22) + blk(tri([6, 48], [40, 26], [74, 48]), o.roof, 3, .3) + blk(tri([31, 13], [40, 4], [49, 13]), o.roof, 2, 0);
      s += '<circle cx="40" cy="20" r="3.2" fill="' + (lit ? LEM : OR) + '" stroke="' + N + '" stroke-width="1.3"/>';
      s += win(15, 54, 10, 10, lit) + win(55, 54, 10, 10, lit) + win(15, 70, 10, 10, lit) + win(55, 70, 10, 10, lit) + door(33, 70, 14, 18, o.roof);
      return { body: s + sign(40, 40, o.glyph, o.ink), top: [40, 4] };
    },
    library: function (o, lit) {
      var s = blk(R(8, 44, 64, 44), CR, 3, .22) + blk(tri([4, 46], [40, 24], [76, 46]), o.roof, 3, .3);
      for (var i = 0; i < 4; i++) s += blk(R(12 + i * 18, 50, 6, 34), WH, 0, 0);
      s += blk(R(6, 84, 68, 4), WH, 2, 0) + win(20, 56, 8, 14, lit) + win(52, 56, 8, 14, lit) + door(35, 70, 10, 14, o.roof);
      s += '<path d="M33 58h14v8H33z" fill="' + o.ink + '" stroke="' + N + '" stroke-width="1.2"/>' + line('M40 58v8', 1, WH);
      return { body: s + sign(40, 39, o.glyph, o.ink), top: [40, 24] };
    },
    cardhouse: function (o, lit) {
      var s = blk(tri([6, 88], [22, 54], [38, 88]), WH, 3, .3) + blk(tri([42, 88], [58, 54], [74, 88]), WH, 3, .3) + blk(tri([24, 54], [40, 22], [56, 54]), CR, 3, .3);
      s += blk(tri([14, 88], [22, 70], [30, 88]), o.roof, 0, 0) + blk(tri([50, 88], [58, 70], [66, 88]), o.roof, 0, 0) + line('M20 54h40', OW);
      s += win(35, 40, 10, 9, lit) + '<text x="22" y="66" text-anchor="middle" font-size="9" fill="' + PK + '" stroke="' + N + '" stroke-width=".5">\u2665</text><text x="58" y="66" text-anchor="middle" font-size="9" fill="' + N + '">\u2660</text>';
      return { body: s + sign(40, 60, o.glyph, o.ink), top: [40, 22] };
    },
    arcade: function (o, lit) {
      var s = blk(R(8, 40, 64, 48), WH, 3, .22) + blk(R(6, 34, 68, 8), o.roof, 2, 0);
      for (var i = 0; i < 8; i++) s += '<path d="M' + (8 + i * 8) + ' 52l4 -10h8l-4 10z" fill="' + (i % 2 ? WH : o.roof) + '" stroke="' + N + '" stroke-width="1.2"' + J + '/>';
      s += win(14, 58, 22, 18, lit) + door(46, 62, 16, 26, o.roof);
      s += '<circle cx="25" cy="67" r="4" fill="' + (lit ? PK : CR) + '" stroke="' + N + '" stroke-width="1.2"/>';
      return { body: s + sign(40, 28, o.glyph, o.ink), top: [40, 18] };
    },
    keep: function (o, lit) {
      var wall = [[14, 32], [22, 32], [22, 38], [30, 38], [30, 32], [38, 32], [38, 38], [42, 38], [42, 32], [50, 32], [50, 38], [58, 38], [58, 32], [66, 32], [66, 88], [14, 88]];
      var s = blk(R(30, 14, 20, 16), CR, 2, .3) + ext(D(wall), 3) + '<path d="' + D(wall) + '" fill="' + CR + '"/>' + hatch(R(52, 38, 14, 50)) + '<path d="' + D(wall) + '" fill="none" stroke="' + N + '" stroke-width="' + OW + '"' + J + '/>';
      s += line('M14 40h52', 1.2) + blk(tri([27, 15], [40, 2], [53, 15]), o.roof, 2, .3);
      s += win(36, 18, 8, 8, lit) + win(20, 50, 8, 12, lit) + win(52, 50, 8, 12, lit) + door(32, 66, 16, 22, o.roof);
      return { body: s + sign(40, 46, o.glyph, o.ink), top: [40, 2] };
    },
    hall: function (o, lit) {
      var s = blk(dome(40, 50, 26, 22), o.roof, 3, .3) + blk(R(8, 50, 64, 38), WH, 3, .22);
      for (var i = 0; i < 8; i++) s += '<rect x="' + (8 + i * 8) + '" y="82" width="8" height="6" fill="' + (i % 2 ? N : WH) + '"/>';
      s += line('M8 82h64', 1.4) + win(14, 58, 10, 14, lit) + win(56, 58, 10, 14, lit) + door(33, 60, 14, 22, o.roof);
      return { body: s + sign(40, 40, o.glyph, o.ink), top: [40, 28] };
    }
  };
  // Lit adds a lamp and a flower box; Flag a pennant in the game's ink.
  function lamp() {
    return line('M74 88V64', 4.4) + line('M74 88V64', 1.8, OR) + ext(D(R(70.5, 57, 7, 7)), 1.5) +
      '<rect x="70.5" y="57" width="7" height="7" rx="1.5" fill="' + LEM + '" stroke="' + N + '" stroke-width="1.4"/>';
  }
  function flowers() {
    return ext(D(R(0, 83, 12, 5)), 1.5) + '<rect x="0" y="83" width="12" height="5" fill="' + OR + '" stroke="' + N + '" stroke-width="1.4"/>' +
      '<circle cx="3" cy="81" r="2.1" fill="' + PK + '" stroke="' + N + '" stroke-width="1"/><circle cx="7" cy="80" r="2.1" fill="' + LEM + '" stroke="' + N + '" stroke-width="1"/><circle cx="10.4" cy="81.5" r="1.9" fill="' + PK + '" stroke="' + N + '" stroke-width="1"/>';
  }
  function flag(top, ink) {
    var x = top[0], y = top[1], d = 'M' + x + ' ' + (y - 14) + 'h16l-4 4 4 4h-16z';
    return '<g class="tw-flag">' + line('M' + x + ' ' + y + 'v-14', 1.8) + '<g class="tw-pen">' + ext(d, 2) + '<path d="' + d + '" fill="' + ink + '" stroke="' + N + '" stroke-width="1.6"' + J + '/></g></g>';
  }
  // An empty lot: a dotted cream plot with a dashed line and a sign. ready: the sign is in the game's ink with a plus.
  function lot(o) {
    var c = o.ready ? o.ink : '#7d7ff7';
    return '<rect x="8" y="70" width="64" height="18" rx="3" fill="' + CR + '" stroke="' + N + '" stroke-width="1.6" stroke-dasharray="4 3"/>' + dotsIn(10, 72, 60, 14, 6) +
      line('M40 88V62', 4.4) + line('M40 88V62', 1.8, OR) + ext(D(R(26, 48, 28, 16)), 2) +
      '<rect x="26" y="48" width="28" height="16" fill="' + WH + '" stroke="' + N + '" stroke-width="1.8"/>' +
      '<text x="40" y="60" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="' + (String(o.glyph).length > 1 ? 8 : 10) + '" fill="' + c + '">' + esc(o.glyph) + '</text>' +
      (o.ready ? '<circle cx="55" cy="49" r="6" fill="' + N + '"/><circle cx="54" cy="48" r="6" fill="' + o.ink + '" stroke="' + N + '" stroke-width="1.6"/><path d="M54 45v6M51 48h6" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>' : '');
  }
  function building(kind, stage, o) {
    o = o || {};
    var fn = KINDS[kind] || KINDS.tower, s = '<svg viewBox="0 -16 80 112" class="tw-b tw-s' + stage + '" aria-hidden="true">';
    s += '<ellipse cx="41" cy="90" rx="38" ry="4.4" fill="' + N + '"/><ellipse cx="40" cy="89" rx="38" ry="4.4" fill="' + LIME + '" stroke="' + N + '" stroke-width="1.4"/>';
    if (!stage) return s + lot(o) + '</svg>';
    var b = fn(o, stage >= 2);
    s += b.body;
    if (stage >= 2) s += lamp() + flowers();
    if (stage >= 3) s += flag(b.top, o.ink);
    return s + '</svg>';
  }

  // The sky: a lemon sun on its block, two outlined clouds, lime and mint hills with hatch, a few pop marks.
  var SUN = []; for (var si = 0; si < 20; si++) SUN.push([330 + 16 * Math.cos(si * Math.PI / 10), 30 + 16 * Math.sin(si * Math.PI / 10)]);
  var hill1 = 'M0 104c50-30 110-34 170-10s120 18 220-12v38H0z', hill2 = 'M0 114c70-18 140-16 210-4s120 6 180-8v18H0z';
  var SKY = '<svg viewBox="0 0 390 120" preserveAspectRatio="xMidYMax slice" class="tw-sky" aria-hidden="true">' +
    '<g fill="none" stroke="' + N + '" stroke-width="2" stroke-linecap="round"><path d="M292 10v8M288 14h8M372 70v6M369 73h6"/><circle cx="296" cy="56" r="3.4"/><circle cx="14" cy="16" r="3.4"/></g>' +
    '<circle cx="12" cy="74" r="2.4" fill="' + N + '"/><circle cx="378" cy="8" r="2.4" fill="' + PK + '" stroke="' + N + '" stroke-width="1.2"/>' +
    '<path d="M300 76l4-8M306 76l4-8" stroke="' + N + '" stroke-width="1.8" stroke-linecap="round"/>' +
    '<circle cx="333" cy="33" r="16" fill="' + N + '"/><circle cx="330" cy="30" r="16" fill="' + LEM + '" stroke="' + N + '" stroke-width="2.4"/>' + hatch(SUN, 337, 4) + '<circle cx="330" cy="30" r="16" fill="none" stroke="' + N + '" stroke-width="2.4"/>' + line('M322 26a9 9 0 0 1 6-5', 2, WH) +
    '<g stroke="' + N + '" stroke-width="2.2" stroke-linejoin="round"><path d="M52 39h48a8 8 0 0 0-8-10 13 13 0 0 0-24-3 9 9 0 0 0-16 13z" fill="' + N + '" transform="translate(3 3)"/><path d="M52 39h48a8 8 0 0 0-8-10 13 13 0 0 0-24-3 9 9 0 0 0-16 13z" fill="' + WH + '"/>' +
    '<path d="M206 52h38a7 7 0 0 0-7-8 10 10 0 0 0-19-2 7 7 0 0 0-12 10z" fill="' + N + '" transform="translate(3 3)"/><path d="M206 52h38a7 7 0 0 0-7-8 10 10 0 0 0-19-2 7 7 0 0 0-12 10z" fill="' + WH + '"/></g>' +
    '<path d="' + hill1 + '" fill="' + LIME + '" stroke="' + N + '" stroke-width="2.4"' + J + '/>' +
    '<path d="' + hill2 + '" fill="#34e2c4" stroke="' + N + '" stroke-width="2.4"' + J + '/></svg>';

  // A lot's colours from its place in the street: a bright roof and the stamp ink (the Passport's four inks).
  var ROOFS = ['#ff5fa8', '#7d7ff7', '#34e2c4', '#ffb547', '#8f5cff', '#4fe3ec', '#b9f14d', '#5bb8f7', '#ffe36e'];
  var INKS = ['#2f5d9a', '#b8322a', '#2e7d4f', '#6a3d9a'];
  function colours(i, glyph) { return { roof: ROOFS[i % ROOFS.length], ink: INKS[i % INKS.length], glyph: glyph }; }

  A.building = building; A.colours = colours; A.SKY = SKY; A.KINDS = Object.keys(KINDS); A.hatch = hatch;
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
