// Looks for 4 adventure games (v1.261.0, offline-apps-design/new-ideas/looks-4/NOTES.md) art: the tables each game draws its
// look from, and the Collection tile pictures. Strings and colours only, no rules. Adds to OGCollectArt.of (after
// js/collect-art.js). Looks never change play.
//   Pip Parade garland: OGCollectArt9.garland(name, w) -> '<svg ...>' (a string of paper things across the fight scene)
//   Pip Swap buttons:   OGCollectArt9.SWAP[name] -> { c: [6 fills], rim: [6 rims], fx } (games/pipswap/ps-art.js draws them;
//                       each set keeps the six hue families, so 'Red round' stays red)
//   Bug Path towers:    OGCollectArt9.BOX[name] -> { a: fill, k: line, fx } (games/bugpath/ui/looks.js paints the tower box)
//   Pip Farm fields:    css/looks9.css (light only); FIELD[name] here is only for the tile picture.
(function (root) {
  'use strict';
  var K = '#3a3326';
  function svg(body) { return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ca">' + body + '</svg>'; }
  function f(n) { return Math.round(n * 10) / 10; }

  // ---- Pip Parade: garlands (hung across the top of the fight scene, light and dark)
  var GAR = {
    bunting: { name: 'Paper Bunting', c: ['#e0533f', '#f2b84b', '#3f8fd0', '#5aa05a'], gap: 22 },
    lights: { name: 'Fairy Lights', c: ['#ffd25a', '#ff8fb0', '#8fd3ff', '#a6e37a'], gap: 20 },
    stars: { name: 'Paper Stars', c: ['#f2c14b', '#fff3c4', '#f7a531'], gap: 26 },
    kite: { name: 'Kite String', c: ['#3f8fd0', '#e0533f', '#f2b84b', '#5aa05a'], gap: 30 }
  };
  // One thing on the string at x, y (the string's point), kind n, colour c.
  function bit(n, x, y, c, i) {
    if (n === 'bunting') return '<path d="M' + f(x - 7) + ' ' + f(y) + 'h14l-7 13z" fill="' + c + '" stroke="' + K + '" stroke-width="1" stroke-linejoin="round"/>';
    if (n === 'lights') return '<circle cx="' + f(x) + '" cy="' + f(y + 8) + '" r="7" fill="' + c + '" opacity=".28"/><rect x="' + f(x - 2) + '" y="' + f(y) + '" width="4" height="3" fill="#4a4a4a"/>' +
      '<ellipse cx="' + f(x) + '" cy="' + f(y + 7) + '" rx="3.2" ry="4.4" fill="' + c + '" stroke="' + K + '" stroke-width=".8"/>';
    if (n === 'stars') { var r = i % 2 ? 5 : 6.5, d = '', k; for (k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .45 : r; d += (k ? 'L' : 'M') + f(x + Math.cos(a) * q) + ' ' + f(y + 6 + r + Math.sin(a) * q); }
      return '<path d="M' + f(x) + ' ' + f(y) + 'v6" stroke="' + K + '" stroke-width=".8"/><path d="' + d + 'z" fill="' + c + '" stroke="' + K + '" stroke-width=".9" stroke-linejoin="round"/>'; }
    // kite: a small diamond on a short line, its tail with two bows
    return '<path d="M' + f(x) + ' ' + f(y) + 'v3" stroke="' + K + '" stroke-width=".8"/><path d="M' + f(x) + ' ' + f(y + 3) + 'l6 7-6 9-6-9z" fill="' + c + '" stroke="' + K + '" stroke-width="1" stroke-linejoin="round"/>' +
      '<path d="M' + f(x) + ' ' + f(y + 3) + 'l6 7h-6z" fill="#fff" opacity=".45"/><path d="M' + f(x) + ' ' + f(y + 19) + 'q-3 4 0 7t0 6" fill="none" stroke="' + K + '" stroke-width=".9"/>' +
      '<path d="M' + f(x - 2) + ' ' + f(y + 23) + 'l2 1.2 2-1.2M' + f(x - 2) + ' ' + f(y + 29) + 'l2 1.2 2-1.2" fill="none" stroke="#e0533f" stroke-width="1.3"/>';
  }
  // The string sags between pegs about 130 px apart; things hang along it every gap px. fill: the SVG is 100% wide and
  // keeps its middle (a narrow scene shows the middle of a w-wide string, at full size).
  function garland(n, w, fill) {
    var g = GAR[n];
    if (!g) return '';
    w = Math.max(60, Math.round(w || 360));
    var segs = Math.max(2, Math.round(w / 130)), sw = w / segs, sag = 9, line = 'M0 3', out = '', i, x, t, y;
    for (i = 0; i < segs; i++) line += 'Q' + f(sw * i + sw / 2) + ' ' + f(3 + sag * 2) + ' ' + f(sw * (i + 1)) + ' 3';
    for (i = 0, x = g.gap / 2; x < w - 4; x += g.gap, i++) {
      t = (x % sw) / sw; y = 3 + sag * 4 * t * (1 - t);
      out += bit(n, x, y, g.c[i % g.c.length], i);
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + (fill ? '100%' : w) + '" height="44" viewBox="0 0 ' + w + ' 44"' + (fill ? ' preserveAspectRatio="xMidYMin slice"' : '') + ' aria-hidden="true"><path d="' + line + '" fill="none" stroke="' + K + '" stroke-width="1.2"/>' + out + '</svg>';
  }
  function garTile(n) {
    var g = GAR[n], s = '<rect x="6" y="10" width="52" height="44" rx="6" fill="#e3e2fb" stroke="' + K + '" stroke-width="1.5"/><rect x="6" y="40" width="52" height="14" rx="0" fill="#ead3b6"/>' +
      '<path d="M6 40h52" stroke="' + K + '" stroke-width="1"/><path d="M6 14Q32 30 58 14" fill="none" stroke="' + K + '" stroke-width="1.2"/>';
    if (!g) return svg(s + '<circle cx="24" cy="46" r="4" fill="#7a3fb0"/><circle cx="38" cy="46" r="4" fill="#e6ad1f"/>');
    [13, 23, 32, 41, 51].forEach(function (x, i) { var t = (x - 6) / 52; s += bit(n, x, 14 + 16 * 4 * t * (1 - t) * .5, g.c[i % g.c.length], i); });
    return svg(s);
  }

  // ---- Pip Swap: button sets. fx: 'grain' wood lines, 'pearl' shell ridges and a sheen, 'stripe' a candy stripe, 'glass' a raindrop shine
  var SWAP = {
    wood: { c: ['#b5523b', '#c99a3a', '#6f8a3e', '#4f6f8f', '#7d5a86', '#8a5a33'], rim: ['#5e2617', '#6b4c12', '#34461a', '#233a52', '#3e2a45', '#47290f'], fx: 'grain' },
    shell: { c: ['#ec8f84', '#f2d277', '#8cc490', '#86acdf', '#b799d4', '#c99c74'], rim: ['#a4463c', '#9a7a1c', '#3f7a47', '#365f97', '#6a4895', '#7a5434'], fx: 'pearl' },
    sweet: { c: ['#ef4a5a', '#ffc531', '#3cc46a', '#3a8ef0', '#b356e0', '#b07038'], rim: ['#9a1a2a', '#a6720a', '#17733a', '#1a4f9e', '#6a2394', '#5e3612'], fx: 'stripe' },
    rain: { c: ['#e0625a', '#f0c040', '#4fb070', '#4a90e0', '#9a68d0', '#a87850'], rim: ['#8e2a24', '#8a6a10', '#22683a', '#1f4f8e', '#552f86', '#5c3e1e'], fx: 'glass' }
  };
  var SHAPE = [
    function (c, r) { return '<circle cx="0" cy="0" r="9" fill="' + c + '" stroke="' + r + '" stroke-width="2"/>'; },
    function (c, r) { return '<rect x="-8" y="-8" width="16" height="16" rx="3.5" fill="' + c + '" stroke="' + r + '" stroke-width="2"/>'; },
    function (c, r) { return '<path d="M0-9l2.5 5.5 6 .6-4.5 4 1.4 6L0 4l-5.4 3.1 1.4-6-4.5-4 6-.6z" fill="' + c + '" stroke="' + r + '" stroke-width="2" stroke-linejoin="round"/>'; },
    function (c, r) { return '<path d="M0-9l9 15H-9z" fill="' + c + '" stroke="' + r + '" stroke-width="2" stroke-linejoin="round"/>'; }
  ];
  function swapTile(n) {
    var x = SWAP[n] || { c: ['#d8433b', '#e6ad1f', '#3f9a4f', '#2f6fc0'], rim: ['#8e211b', '#8a6206', '#1f5c2a', '#173f75'], fx: '' }, s = '<rect x="4" y="4" width="56" height="56" rx="8" fill="#f3ead8" stroke="' + K + '" stroke-width="1.5"/>';
    [[21, 21], [43, 21], [21, 43], [43, 43]].forEach(function (p, i) {
      s += '<g transform="translate(' + p[0] + ' ' + p[1] + ')">' + SHAPE[i](x.c[i], x.rim[i]);
      if (x.fx === 'grain') s += '<path d="M-5-3q5-2 10 0M-5 2q5-2 10 0" stroke="' + x.rim[i] + '" stroke-width=".9" fill="none" opacity=".6"/>';
      else if (x.fx === 'pearl') s += '<path d="M-4 3q4-7 8 0M-2 4q2-4 4 0" stroke="#fff" stroke-width=".9" fill="none" opacity=".8"/>';
      else if (x.fx === 'stripe') s += '<path d="M-6 5L5-6" stroke="#fff" stroke-width="2.2" opacity=".8"/>';
      else if (x.fx === 'glass') s += '<path d="M-3-6c1.4 2 2.4 3.4 2.4 4.6a2.4 2.4 0 0 1-4.8 0c0-1.2 1-2.6 2.4-4.6z" fill="#fff" opacity=".85"/>';
      else s += '<circle cx="-2" cy="-2" r="1.1" fill="' + x.rim[i] + '"/><circle cx="2" cy="2" r="1.1" fill="' + x.rim[i] + '"/>';
      s += '</g>';
    });
    return svg(s);
  }

  // ---- Bug Path: tower boxes. a: the box, k: its line, fx: 'check' gingham, 'fold' paper creases, 'bevel' stone, 'frost' snow on top
  var BOX = {
    picnic: { a: '#fdf3f1', k: '#8e2a24', fx: 'check', c: '#d9534f' },
    crane: { a: '#f8f4ea', k: '#5a5346', fx: 'fold', c: '#b9b09a' },
    pale: { a: '#ecebe6', k: '#77746b', fx: 'bevel', c: '#ffffff' },
    frost: { a: '#eef7fc', k: '#2a5a72', fx: 'frost', c: '#5aa7c9' }
  };
  function boxTile(n) {
    var b = BOX[n] || { a: '#fcfbf4', k: K, fx: '' }, s = '<rect x="4" y="4" width="56" height="56" rx="6" fill="#efe8dc"/><path d="M4 50Q20 40 34 48T60 44" stroke="#6b5536" stroke-width="2" fill="none" stroke-dasharray="4 3" opacity=".6"/>' +
      '<rect x="14" y="14" width="36" height="36" fill="' + b.a + '" stroke="' + b.k + '" stroke-width="1.6"/>';
    if (b.fx === 'check') s += '<path d="M20 14v36M26 14v36M32 14v36M38 14v36M44 14v36M14 20h36M14 26h36M14 32h36M14 38h36M14 44h36" stroke="' + b.c + '" stroke-width="2.6" opacity=".22"/>';
    else if (b.fx === 'fold') s += '<path d="M14 14l36 36M50 14L14 50M32 14v36" stroke="' + b.c + '" stroke-width="1" opacity=".8"/>';
    else if (b.fx === 'bevel') s += '<path d="M15.5 48.5V15.5h33" stroke="#fff" stroke-width="2"/><path d="M48.5 15.5v33h-33" stroke="#b9b6ad" stroke-width="2"/>';
    else if (b.fx === 'frost') s += '<path d="M14 14h36v4q-3 4-6 1t-6 2-6-1-6 2-6-1-6 1z" fill="#fff" stroke="' + b.c + '" stroke-width="1.2" stroke-linejoin="round"/><path d="M44 42l4 4M48 42l-4 4M46 41v6M43 44h6" stroke="' + b.c + '" stroke-width="1"/>';
    // a small tower on the box: a stamp tower's barrel and cap
    return svg(s + '<rect x="27" y="26" width="10" height="16" rx="2" fill="#7a8d9e" stroke="' + K + '" stroke-width="1.4"/><rect x="24" y="22" width="16" height="6" rx="2" fill="#c0261f" stroke="' + K + '" stroke-width="1.4"/>');
  }

  // ---- Pip Farm: field themes (the tile only; the farm reads css/looks9.css)
  var FIELD = {
    meadow: { g: '#9cc96b', d: '#6f9e4c', h: '#b4d98a' },
    orchard: { g: '#8dbf5e', d: '#4f7f36', h: '#a9d17f', tree: '#3f7a3a', fruit: '#d8433b' },
    paddy: { g: '#a9d49a', d: '#5f9a6a', h: '#cfe6c0', water: '#9fd0e6' },
    seaside: { g: '#b9d58a', d: '#7a9e5a', h: '#efdcaa', sea: '#6fb7d9' },
    mandarin: { g: '#86b85a', d: '#4f7f36', h: '#a9d17f', tree: '#3f7a3a', fruit: '#f39a1e', lantern: '#c62828' }
  };
  function fieldTile(n) {
    var x = FIELD[n] || FIELD.meadow, s = '<rect x="4" y="4" width="56" height="56" rx="6" fill="' + x.g + '" stroke="' + x.d + '" stroke-width="2"/>';
    s += '<rect x="5" y="5" width="54" height="16" rx="5" fill="' + x.h + '"/>';
    if (x.sea) s += '<path d="M5 13q6-3 12 0t12 0 12 0 12 0 6 0V8a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3z" fill="' + x.sea + '"/>';
    if (x.tree) [14, 32, 50].forEach(function (cx, i) { s += '<rect x="' + (cx - 1.2) + '" y="13" width="2.4" height="6" fill="#6b4a2a"/><circle cx="' + cx + '" cy="11" r="5" fill="' + x.tree + '"/>' +
      '<circle cx="' + (cx - 2) + '" cy="10" r="1.3" fill="' + x.fruit + '"/><circle cx="' + (cx + 2) + '" cy="12" r="1.3" fill="' + x.fruit + '"/>' + (x.lantern && i === 1 ? '<rect x="' + (cx - 2) + '" y="15" width="4" height="5" rx="1.5" fill="' + x.lantern + '"/>' : ''); });
    // three plots with a die in each
    [10, 26, 42].forEach(function (px) {
      s += '<rect x="' + px + '" y="27" width="13" height="27" rx="2" fill="' + (x.water ? x.water : '#8a5a33') + '" opacity="' + (x.water ? '.9' : '.75') + '"/>';
      if (x.water) s += '<path d="M' + (px + 2) + ' 32v18M' + (px + 6.5) + ' 32v18M' + (px + 11) + ' 32v18" stroke="#4f8f3a" stroke-width="1.4" stroke-dasharray="2 2"/>';
      s += '<rect x="' + (px + 2) + '" y="34" width="9" height="9" rx="2" fill="#fbf6e6" stroke="' + K + '" stroke-width="1"/><circle cx="' + (px + 6.5) + '" cy="38.5" r="1.3" fill="' + K + '"/>';
    });
    return svg(s);
  }

  var ART = {};
  ART['pipparade.garland.none'] = function () { return garTile(''); };
  Object.keys(GAR).forEach(function (n) { ART['pipparade.garland.' + n] = function () { return garTile(n); }; });
  ART['pipswap.buttons.classic'] = function () { return swapTile(''); };
  Object.keys(SWAP).forEach(function (n) { ART['pipswap.buttons.' + n] = function () { return swapTile(n); }; });
  ART['bugpath.box.card'] = function () { return boxTile(''); };
  Object.keys(BOX).forEach(function (n) { ART['bugpath.box.' + n] = function () { return boxTile(n); }; });
  Object.keys(FIELD).forEach(function (n) { ART['pipfarm.field.' + n] = function () { return fieldTile(n); }; });
  var A = root.OGCollectArt;
  if (A && A.of) { var of = A.of; A.of = function (id) { return ART[id] ? ART[id]() : of(id); }; }
  root.OGCollectArt9 = { garland: garland, GAR: GAR, SWAP: SWAP, BOX: BOX, FIELD: FIELD, of: function (id) { return ART[id] ? ART[id]() : ''; } };
})(typeof window !== 'undefined' ? window : globalThis);
