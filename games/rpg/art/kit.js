// RPG art kit (Outline Pop): one navy outline on every shape, a navy extrusion stepped down-right, flat pop fills,
// navy hatching on the shade side (light from the top-left). No gradients. Drawings only, as SVG strings.
// Also the generic people builders (a back view for fights, a 3/4 face for story scenes) driven by a look.
// Names nothing from any scenario. window.RPGArt.
(function (root) {
  'use strict';
  var N = '#1f1c4d', SW = 2.6, uid = 0;
  var P = { white: '#ffffff', pink: '#ff5fa8', lemon: '#ffe36e', orange: '#ffb547', cream: '#fff4d8', violet: '#8f5cff',
    peri: '#7d7ff7', mint: '#34e2c4', lime: '#b9f14d', aqua: '#4fe3ec', sky: '#5bb8f7', skin: '#ffd0b0', skin2: '#c68660',
    red: '#ff6b5a', sand: '#f6d58e', sand2: '#e8b96a', stone: '#d9cdb4', stone2: '#b9a98a' };
  function defs() {
    return '<defs><pattern id="h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="' + N + '" stroke-width="1.25"/></pattern>' +
      '<pattern id="d" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.1" fill="' + N + '"/></pattern>' +
      '<pattern id="d2" width="4.6" height="4.6" patternUnits="userSpaceOnUse"><circle cx="2.3" cy="2.3" r=".75" fill="' + N + '"/></pattern></defs>';
  }
  // A shape: extrusion (navy, down-right), fill, optional texture clipped to a band, outline.
  function sh(d, fill, o) {
    o = o || {};
    var ex = o.ex == null ? 3 : o.ex, s = '';
    if (ex) s += '<path d="' + d + '" transform="translate(' + ex + ' ' + ex + ')" fill="' + N + '" stroke="' + N + '" stroke-width="' + SW + '" stroke-linejoin="round"/>';
    s += '<path d="' + d + '" fill="' + fill + '"/>';
    if (o.tex) {
      var id = 'c' + (++uid);
      s += '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + id + ')">' +
        (o.band ? '<rect x="' + o.band[0] + '" y="' + o.band[1] + '" width="' + o.band[2] + '" height="' + o.band[3] + '" fill="url(#' + o.tex + ')"/>' : '<rect x="-500" y="-500" width="1500" height="1500" fill="url(#' + o.tex + ')"/>') + '</g>';
    }
    return s + '<path d="' + d + '" fill="none" stroke="' + N + '" stroke-width="' + (o.w || SW) + '" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  function circ(cx, cy, r, f, o) { return sh('M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z', f, o); }
  function rect(x, y, w, h, f, o) { return sh('M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z', f, o); }
  function tube(d, col, w) { return '<path d="' + d + '" stroke="' + N + '" stroke-width="' + (w + 5) + '" fill="none" stroke-linecap="round"/><path d="' + d + '" stroke="' + col + '" stroke-width="' + w + '" fill="none" stroke-linecap="round"/>'; }
  function line(d, w, col) { return '<path d="' + d + '" stroke="' + (col || N) + '" stroke-width="' + (w || 1.5) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function wrap(vb, body, attr) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" ' + (attr || 'aria-hidden="true"') + '>' + defs() + body + '</svg>'; }

  // ---- people seen from behind (viewBox -4 -6 98 130): head top ~6, shoulders ~50 ----
  var TORSO = 'M20 60 Q18 50 30 48 L60 48 Q72 50 70 60 L68 120 L22 120 Z';
  function backBody(coat, skin, tex) {
    return tube('M22 60 L14 92', coat, 9) + tube('M68 60 L76 92', coat, 9) +
      circ(13, 96, 5, skin) + circ(77, 96, 5, skin) +
      sh('M38 38 h14 v12 h-14z', skin, { ex: 0 }) +
      sh(TORSO, coat, { tex: tex || 'h', band: tex ? null : [56, 40, 20, 90] }) + line('M45 50 L45 118', 1.4);
  }
  function backHead(hair, skin) {
    return circ(26, 30, 4, skin, { ex: 0 }) + circ(64, 30, 4, skin, { ex: 0 }) +
      sh('M45 8 C60 8 64 20 63 32 C62 42 55 46 45 46 C35 46 28 42 27 32 C26 20 30 8 45 8z', hair, { tex: 'h', band: [54, 0, 14, 50] });
  }
  // ---- a 3/4 face for story scenes (viewBox 0 0 96 120). mood: flat | smile | sad | open ----
  function face(skin, mood, coat) {
    var mouth = mood === 'smile' ? line('M45 58 q6 5 12 0', 2.2) : mood === 'sad' ? line('M45 62 q6 -4 12 0', 2.2) :
      mood === 'open' ? sh('M46 58 h10 v5 q-5 4 -10 0z', N, { ex: 0, w: 1.6 }) : line('M46 60 h10', 2.2);
    return sh('M18 120 Q16 90 34 86 L62 86 Q80 90 78 120z', coat || P.peri, { tex: 'h', band: [64, 84, 20, 40] }) +
      sh('M40 70 h16 v18 h-16z', skin, { ex: 0 }) +
      sh('M48 14 C68 14 74 30 72 46 C70 62 60 74 48 74 C36 74 26 62 26 46 C24 30 30 14 48 14z', skin, { tex: 'h', band: [64, 10, 14, 70] }) +
      '<ellipse cx="44" cy="46" rx="2.2" ry="3" fill="' + N + '"/><ellipse cx="60" cy="46" rx="2" ry="2.8" fill="' + N + '"/>' +
      line(mood === 'sad' ? 'M39 36 l8 3 M56 39 l8 -3' : 'M39 38 h8 M56 38 h8', 2.2) + mouth;
  }
  // A white place circle (unvisited), and a round place badge with an icon inside (viewBox 0 0 60 60).
  function badge(fill, inner) { return circ(30, 30, 24, fill, { ex: 4 }) + (inner || ''); }
  // An SVG string as an <img> source (data: URI), for canvas or plain <img> tags.
  function uri(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }

  var A = { N: N, P: P, SW: SW, defs: defs, sh: sh, circ: circ, rect: rect, tube: tube, line: line, wrap: wrap,
    backBody: backBody, backHead: backHead, face: face, badge: badge, uri: uri };
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.RPGArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
