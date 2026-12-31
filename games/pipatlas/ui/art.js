// Pip Atlas art: the map, shapes, land chips and icons, as SVG text. Drawing only: reads no rule it could change.
// Each land has its own mark (tree, wheat, waves, house, peak, mole face), so colour is never the only signal.
(function (root) {
  'use strict';
  var A = root.Atlas, D = A.D, N = A.N, C = 22, PAD = 6;
  var Art = root.AtlasArt = { C: C, PAD: PAD, W: N * C + PAD * 2 };

  Art.glyph = function (t, x, y, alpha) {
    var L = D.LANDS[t]; if (!L) return '';
    var o = alpha == null ? '' : ' opacity="' + alpha + '"';
    var s = '<g transform="translate(' + x + ' ' + y + ')"' + o + '><rect width="22" height="22" fill="' + L.fill + '"/>';
    var k = L.ink;
    if (t === 'w') s += '<path d="M11 3.5 16.5 14h-11z" fill="' + k + '"/><path d="M11 8 17.5 17.5h-13z" fill="' + k + '"/><rect x="10" y="17" width="2" height="3" fill="#7a5a3a"/>';
    else if (t === 'f') s += '<g stroke="' + k + '" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M6 18V8M11 18V6M16 18V8"/><path d="M6 10l-2-2M6 10l2-2M11 8l-2-2M11 8l2-2M16 10l-2-2M16 10l2-2"/></g>';
    else if (t === 'a') s += '<g stroke="' + k + '" stroke-width="1.7" stroke-linecap="round" fill="none"><path d="M3.5 9q3.7-3 7.5 0t7.5 0"/><path d="M3.5 15q3.7-3 7.5 0t7.5 0"/></g>';
    else if (t === 'v') s += '<path d="M4.5 11 11 5l6.5 6" fill="none" stroke="' + k + '" stroke-width="2" stroke-linejoin="round"/><rect x="6.5" y="11" width="9" height="7" fill="' + k + '"/><rect x="9.6" y="13.5" width="2.8" height="4.5" fill="#fff6e8"/>';
    else if (t === 'h') s += '<path d="M2.5 18.5 9 6l3.5 6 2-3 5 9.5z" fill="' + k + '"/><path d="M7 9.8 9 6l2 3.6-1 .9-1-1z" fill="#fff"/>';
    else if (t === 'm') s += '<ellipse cx="11" cy="13.5" rx="7" ry="5.5" fill="' + k + '"/><circle cx="8.5" cy="12.5" r="1.1" fill="#fff"/><circle cx="13.5" cy="12.5" r="1.1" fill="#fff"/><ellipse cx="11" cy="15.6" rx="1.8" ry="1.2" fill="#f2a3b5"/><path d="M5 19.5h12" stroke="#7d6c58" stroke-width="1.4" stroke-linecap="round"/>';
    return s + '</g>';
  };
  // An isle lake (map B's landmark): water with a small island ring, so it reads apart from drawn water.
  function isle(x, y) {
    return '<g transform="translate(' + x + ' ' + y + ')"><rect width="22" height="22" fill="#9fd3ec"/><path d="M3.5 17q3.7-2.6 7.5 0t7.5 0" fill="none" stroke="#2f7fae" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="11" cy="10.5" rx="6" ry="3.6" fill="#e8d9b0" stroke="#7d6c58" stroke-width="1"/><path d="M11 10V4.5" stroke="#7a5a3a" stroke-width="1.3"/><path d="M11 4.5q-3.5-.3-4.5 2M11 4.5q3.5-.3 4.5 2M11 4.5q-1.2 1.6-1.6 3.4" fill="none" stroke="#3f7d3a" stroke-width="1.5" stroke-linecap="round"/></g>';
  }
  function stoneMark(x, y, covered) {
    if (covered) return '<g transform="translate(' + x + ' ' + y + ')"><circle cx="18" cy="4" r="2.6" fill="#fffaf0" stroke="#7d6c58" stroke-width="1"/><circle cx="18" cy="4" r="1" fill="#7d6c58"/></g>';
    return '<g transform="translate(' + x + ' ' + y + ')" fill="#cfc3ad"><ellipse cx="7" cy="14" rx="3" ry="2.4"/><ellipse cx="14" cy="15" rx="3.6" ry="2.6"/><ellipse cx="11" cy="9" rx="2.6" ry="2.2"/></g>';
  }

  // The map. g: cells (array), mapId. opt: { ghost: { idx, t, ok, hold }, lit: [index], glow: [index], label, id, ink: [index] }
  Art.map = function (g, mapId, opt) {
    opt = opt || {};
    var W = Art.W, s = [], stones = {}, marks = {};
    A.stoneIdx(mapId).forEach(function (i) { stones[i] = 1; });
    D.MAPS[mapId].marks.forEach(function (p) { marks[A.idx(p[0], p[1])] = 1; });
    s.push('<svg class="map"' + (opt.id ? ' id="' + opt.id + '"' : '') + ' viewBox="0 0 ' + W + ' ' + W + '" role="img" aria-label="' + (opt.label || 'Your map, 11 by 11') + '">');
    s.push('<rect x="1" y="1" width="' + (W - 2) + '" height="' + (W - 2) + '" rx="8" fill="#f3e6c8" stroke="#b9a37a" stroke-width="2"/>');
    s.push('<g transform="translate(' + PAD + ' ' + PAD + ')">');
    s.push('<rect width="' + N * C + '" height="' + N * C + '" fill="#fffaf0"/>');
    // two unseen squares, the first and the last: the Zoom (js/grid-zoom.js) measures a square by them
    s.push('<rect class="csz" width="' + C + '" height="' + C + '" fill="none" pointer-events="none"/><rect class="csz" x="' + (N - 1) * C + '" y="' + (N - 1) * C + '" width="' + C + '" height="' + C + '" fill="none" pointer-events="none"/>');
    var lit = {}, anyLit = !!(opt.lit && opt.lit.length), ink = {};
    (opt.lit || []).forEach(function (i) { lit[i] = 1; });
    (opt.ink || []).forEach(function (i) { ink[i] = 1; });
    for (var i = 0; i < g.length; i++) {
      var x = (i % N) * C, y = Math.floor(i / N) * C, t = g[i], dim = anyLit && !lit[i] ? 0.4 : null;
      if (stones[i] && t === '.') s.push(stoneMark(x, y, false));
      if (t === '.') continue;
      var cell = marks[i] && t === 'a' ? isle(x, y) : Art.glyph(t, x, y, null);
      s.push('<g class="c' + (ink[i] ? ' ink' : '') + '" data-i="' + i + '"' + (dim != null && !marks[i] ? ' opacity="' + dim + '"' : '') + '>' + cell + '</g>');
      if (stones[i]) s.push(stoneMark(x, y, true));
    }
    (opt.glow || []).forEach(function (j) {
      s.push('<rect x="' + ((j % N) * C + 2) + '" y="' + (Math.floor(j / N) * C + 2) + '" width="18" height="18" rx="4" fill="none" stroke="#8a5bc4" stroke-width="2" stroke-dasharray="3 2"/>');
    });
    var gl = [];
    for (var k = 1; k < N; k++) gl.push('M' + k * C + ' 0V' + N * C + 'M0 ' + k * C + 'H' + N * C);
    s.push('<path d="' + gl.join('') + '" stroke="#e1d6bf" stroke-width="1"/>');
    s.push('<path d="M' + 5 * C + ' 0V' + N * C + 'M' + 6 * C + ' 0V' + N * C + 'M0 ' + 5 * C + 'H' + N * C + 'M0 ' + 6 * C + 'H' + N * C + '" stroke="#d7c8a8" stroke-width="1" stroke-dasharray="2 3"/>');
    (opt.lit || []).forEach(function (j) {
      s.push('<rect x="' + ((j % N) * C + 1) + '" y="' + (Math.floor(j / N) * C + 1) + '" width="20" height="20" rx="3" fill="none" stroke="#2f3350" stroke-width="2"/>');
    });
    if (opt.ghost) {
      var gh = opt.ghost, col = gh.ok ? '#2f3350' : '#c0392b';
      s.push('<g class="ghost' + (gh.ok ? '' : ' bad') + '">');
      gh.idx.forEach(function (j) { var gx = (j % N) * C, gy = Math.floor(j / N) * C; s.push(Art.glyph(gh.t, gx, gy, 0.62)); if (stones[j]) s.push(stoneMark(gx, gy, true)); });
      gh.idx.forEach(function (j) {
        s.push('<rect x="' + ((j % N) * C + 1) + '" y="' + (Math.floor(j / N) * C + 1) + '" width="20" height="20" rx="3" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-dasharray="4 2.5"/>');
      });
      if (gh.hold != null) s.push('<circle cx="' + ((gh.hold % N) * C + 11) + '" cy="' + (Math.floor(gh.hold / N) * C + 11) + '" r="13" fill="none" stroke="#ffd34d" stroke-width="3" opacity=".9"/>');
      s.push('</g>');
    }
    s.push('</g></svg>');
    return s.join('');
  };
  // The cell under a point on a map svg, or null.
  Art.cellAt = function (svg, cx, cy) {
    var r = svg.getBoundingClientRect(), k = r.width / Art.W;
    var x = Math.floor((cx - r.left - PAD * k) / (C * k)), y = Math.floor((cy - r.top - PAD * k) / (C * k));
    return x < 0 || y < 0 || x >= N || y >= N ? null : { x: x, y: y };
  };

  // A shape on a small dot grid. t: a land, or null (ink outline only).
  Art.shape = function (cells, t, size) {
    var sz = A.size(cells), B = Math.max(sz.w, sz.h, 3), s = ['<svg class="shape" viewBox="-3 -3 ' + (B * C + 6) + ' ' + (B * C + 6) + '" width="' + size + '" height="' + size + '" aria-hidden="true">'];
    var ox = (B - sz.w) * C / 2, oy = (B - sz.h) * C / 2;
    for (var y = 0; y < B; y++) for (var x = 0; x < B; x++) s.push('<circle cx="' + (x * C + 11) + '" cy="' + (y * C + 11) + '" r="1.6" fill="#d7c8a8"/>');
    s.push('<g transform="translate(' + ox + ' ' + oy + ')">');
    cells.forEach(function (p) {
      if (t) s.push(Art.glyph(t, p[0] * C, p[1] * C));
      else s.push('<rect x="' + p[0] * C + '" y="' + p[1] * C + '" width="22" height="22" fill="#fffaf0"/>');
      s.push('<rect x="' + (p[0] * C + .8) + '" y="' + (p[1] * C + .8) + '" width="20.4" height="20.4" rx="2.5" fill="none" stroke="#2f3350" stroke-width="1.6"/>');
    });
    s.push('</g></svg>');
    return s.join('');
  };
  var chipN = 0;
  Art.chip = function (t, size) {
    var id = 'pac' + (chipN++);
    return '<svg class="lchip" viewBox="0 0 22 22" width="' + size + '" height="' + size + '" aria-hidden="true"><clipPath id="' + id + '"><rect width="22" height="22" rx="5"/></clipPath><g clip-path="url(#' + id + ')">' + Art.glyph(t, 0, 0) + '</g></svg>';
  };

  Art.ICON = {
    compass: '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" fill="#fffaf0" stroke="#2f3350" stroke-width="2"/><path d="M15 4l3 11-3 11-3-11z" fill="#d7c8a8"/><path d="M15 4l3 11h-6z" fill="#d9644a"/><circle cx="15" cy="15" r="1.8" fill="#2f3350"/></svg>',
    rotate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>',
    flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18" stroke-dasharray="2 2.5"/><path d="M9 7 4 12l5 5zM15 7l5 5-5 5z"/></svg>',
    undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
    tick: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1d6b3c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    cross: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#c0392b" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    star: '<svg class="star" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#ffd34d" stroke="#b6860f" stroke-width="1.3"/></svg>',
    hourglass: '<svg width="11" height="13" viewBox="0 0 11 13" aria-label="time" style="vertical-align:-2px;margin-right:2px"><path d="M1 1h9M1 12h9M2 1q0 4 3.5 5.5Q2 8 2 12M9 1q0 4-3.5 5.5Q9 8 9 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M3.5 11h4L5.5 9z" fill="currentColor"/></svg>',
    solo: '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="10" r="5" fill="#2f3350"/><path d="M6 26c1-6 5-9 9-9s8 3 9 9z" fill="#2f3350"/><path d="M22 4l1.2 2.5 2.8.3-2 2 .5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-2 2.8-.3z" fill="#ffd34d" stroke="#b6860f" stroke-width=".8"/></svg>',
    pass: '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="9" y="4" width="12" height="21" rx="3" fill="#fffaf0" stroke="#2f3350" stroke-width="2" transform="rotate(-12 15 15)"/><path d="M3 22q5 4 11 2M27 8q-5-4-11-2" fill="none" stroke="#d9644a" stroke-width="2" stroke-linecap="round"/><path d="M14 24l-1.5-2.8M14 24l-3 .6M16 6l1.5 2.8M16 6l3-.6" stroke="#d9644a" stroke-width="2" stroke-linecap="round"/></svg>',
    host: '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="6" y="7" width="13" height="18" rx="2.5" fill="#2f3350"/><rect x="11" y="4" width="13" height="18" rx="2.5" fill="#fffaf0" stroke="#2f3350" stroke-width="2"/><path d="M14.5 10h6v6h-3v-3h-3z" fill="#8cc47a" stroke="#3f7d3a" stroke-width="1"/></svg>',
    player: '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="8" y="3" width="14" height="24" rx="3" fill="#fffaf0" stroke="#2f3350" stroke-width="2"/><path d="M11 8h8v8h-8z" fill="none" stroke="#e1d6bf"/><path d="M11 12h4v4h-4z" fill="#9fd3ec"/><path d="M17 20l6-6 2 2-6 6-2.6.6z" fill="#d9644a" stroke="#2f3350" stroke-width="1"/></svg>',
    leaf: '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="M6 28C6 12 16 5 29 5c0 14-8 23-23 23z" fill="#8cc47a" stroke="#3f7d3a" stroke-width="1.6"/><path d="M8 26 24 10" stroke="#3f7d3a" stroke-width="1.4"/></svg>',
    trophy: '<svg class="trophy" width="86" height="76" viewBox="0 0 86 76" aria-hidden="true"><path d="M18 8h50v6q0 22-25 28Q18 36 18 14z" fill="#ffd34d" stroke="#b6860f" stroke-width="2"/><path d="M18 12H8q0 14 14 16M68 12h10q0 14-14 16" fill="none" stroke="#b6860f" stroke-width="3"/><rect x="37" y="42" width="12" height="12" fill="#e0a91e"/><rect x="26" y="54" width="34" height="10" rx="3" fill="#2f3350"/><path d="M43 14l2.4 5 5.4.6-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.6z" fill="#fff8dd"/><path d="M4 70h78" stroke="#c9b48a" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/></svg>'
  };
})(typeof window !== 'undefined' ? window : globalThis);
