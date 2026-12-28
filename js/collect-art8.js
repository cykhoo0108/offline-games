// Linked games Phase 8 (v1.239.0, offline-apps-design/linked-games/phase8/NOTES.md) art: the 5 festival
// stickers (v1.240.0 Chinese New Year, cny/DESIGN.md), tile pictures for 3 festival looks (the Kite card back is drawn from js/collect-art6.js BACKS) and the small
// Home top-bar drawings. Strings only, no rules. Adds to OGCollectArt.of (after js/collect-art.js).
//   OGCollectArt8.sticker('kite') -> '<svg ...>'   OGCollectArt8.deco('kite') -> '<svg ...>'   OGCollectArt8.COL.kite -> colour
(function (root) {
  'use strict';
  var K = '#3a3326';
  function svg(body) { return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ca">' + body + '</svg>'; }
  // The festival colours: [main, light, ink]. Light and dark themes both read them (stickers are paper).
  var COL = { kite: ['#3f8fd0', '#d8ecfa', '#1f4f7a'], rain: ['#4f7fa8', '#dde9f2', '#24415e'], lantern: ['#c0392b', '#fbe3c4', '#6e1a12'], snow: ['#5aa7c9', '#eaf6fb', '#2a5a72'], cny: ['#c62828', '#fde7b0', '#7a1410'] };
  function kite(x, y, s, a, b) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0-9 7 0 0 11-7 0z" fill="' + a + '" stroke="' + K + '" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M0-9V11M-7 0h14" stroke="' + K + '" stroke-width=".8"/><path d="M0-9 7 0H0z" fill="' + b + '"/>' +
      '<path d="M0 11q-3 4 0 7t0 7" fill="none" stroke="' + K + '" stroke-width="1"/><path d="M-2 15l2 1.2 2-1.2M-2 21l2 1.2 2-1.2" fill="none" stroke="#e0533f" stroke-width="1.4"/></g>';
  }
  function drop(x, y, s, c) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0-6C2-3 3.6-1 3.6 1.2a3.6 3.6 0 0 1-7.2 0C-3.6-1-2-3 0-6z" fill="' + c + '" stroke="' + K + '" stroke-width=".9"/>'; }
  function lantern(x, y, s, glow) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + (glow ? '<circle r="12" fill="#ffd88a" opacity=".45"/>' : '') +
      '<path d="M0-13v3" stroke="' + K + '" stroke-width="1"/><rect x="-3.5" y="-10" width="7" height="2.4" rx=".8" fill="#e6ad1f" stroke="' + K + '" stroke-width=".9"/>' +
      '<ellipse cx="0" cy="0" rx="8" ry="8.6" fill="#d8433b" stroke="' + K + '" stroke-width="1.2"/><path d="M-4-7.6q-2 7.6 0 15.2M4-7.6q2 7.6 0 15.2M0-8.6v17.2" stroke="#8e2018" stroke-width=".8" fill="none"/>' +
      '<rect x="-3.5" y="7.6" width="7" height="2.4" rx=".8" fill="#e6ad1f" stroke="' + K + '" stroke-width=".9"/><path d="M-1.5 10v4M0 10v5M1.5 10v4" stroke="#e6ad1f" stroke-width=".9"/></g>';
  }
  function flake(x, y, s, c) {
    var d = '', i, a;
    for (i = 0; i < 6; i++) { a = i * Math.PI / 3; d += 'M0 0L' + (8 * Math.cos(a)).toFixed(2) + ' ' + (8 * Math.sin(a)).toFixed(2); d += 'M' + (5 * Math.cos(a)).toFixed(2) + ' ' + (5 * Math.sin(a)).toFixed(2) + 'l' + (2.4 * Math.cos(a + .9)).toFixed(2) + ' ' + (2.4 * Math.sin(a + .9)).toFixed(2) + 'M' + (5 * Math.cos(a)).toFixed(2) + ' ' + (5 * Math.sin(a)).toFixed(2) + 'l' + (2.4 * Math.cos(a - .9)).toFixed(2) + ' ' + (2.4 * Math.sin(a - .9)).toFixed(2); }
    return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="' + d + '" stroke="' + c + '" stroke-width="1.6" stroke-linecap="round" fill="none"/>';
  }
  function cloud(x, y, s, c) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M-10 4a5 5 0 0 1 1-9.6A7 7 0 0 1 4-8a6 6 0 0 1 7 6 5 5 0 0 1-1 6z" fill="' + c + '" stroke="' + K + '" stroke-width="1.2" stroke-linejoin="round"/>'; }
  // v1.240.0 Chinese New Year (offline-apps-design/linked-games/cny/DESIGN.md): a lion dance head, a mandarin, firecrackers, a red packet.
  function lion(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><circle r="14" fill="#f2c230" stroke="' + K + '" stroke-width="1.2"/>' +
      '<path d="M-12-6l-3-3M12-6l3-3M-13 3h-3M13 3h3" stroke="#e6ad1f" stroke-width="2" stroke-linecap="round"/><circle cy="-12" r="2.6" fill="#e0533f" stroke="' + K + '" stroke-width=".9"/>' +
      '<ellipse rx="10.4" ry="9.6" fill="#d8433b" stroke="' + K + '" stroke-width="1.2"/><path d="M-8.5-3.2q4-4.6 7.4-1M8.5-3.2q-4-4.6-7.4-1" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="-4.2" cy=".6" r="2.6" fill="#fff" stroke="' + K + '" stroke-width=".8"/><circle cx="4.2" cy=".6" r="2.6" fill="#fff" stroke="' + K + '" stroke-width=".8"/><circle cx="-4" cy="1" r="1.2" fill="' + K + '"/><circle cx="4.4" cy="1" r="1.2" fill="' + K + '"/>' +
      '<ellipse cy="4.4" rx="3" ry="1.8" fill="#f2c230" stroke="' + K + '" stroke-width=".8"/><path d="M-6 6.4q6 5 12 0z" fill="#fff" stroke="' + K + '" stroke-width="1" stroke-linejoin="round"/></g>';
  }
  function orange(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><circle r="5.4" fill="#f59a23" stroke="' + K + '" stroke-width="1"/><circle cx="-1.8" cy="-1.8" r="1.2" fill="#ffd08a"/>' +
      '<path d="M0-5.4q3.4-3.4 6-1.6-2.4 2.6-6 1.6z" fill="#3f9a4f" stroke="' + K + '" stroke-width=".7"/></g>';
  }
  function cracker(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0-9v3" stroke="' + K + '" stroke-width=".8"/>' +
      '<rect x="-2" y="-6" width="4" height="5" rx="1" fill="#d8433b" stroke="' + K + '" stroke-width=".8"/><rect x="-2" y="0" width="4" height="5" rx="1" fill="#d8433b" stroke="' + K + '" stroke-width=".8"/>' +
      '<path d="M-2-3.5h4M-2 2.5h4" stroke="#f2c230" stroke-width="1"/></g>';
  }
  function packet(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-5" y="-7" width="10" height="14" rx="1.6" fill="#d8433b" stroke="' + K + '" stroke-width="1"/>' +
      '<path d="M-5-3.4q5 3.4 10 0" fill="none" stroke="#a8322a" stroke-width=".9"/><circle cy="1.2" r="2.6" fill="#f2c230" stroke="#a8781a" stroke-width=".7"/></g>';
  }
  // A festival sticker: a scalloped paper disc in the festival's colours with its motif.
  function scallop(c) {
    var d = '', i, a, n = 16;
    for (i = 0; i < n; i++) { a = (i / n) * Math.PI * 2; d += (i ? 'L' : 'M') + (32 + 26 * Math.cos(a)).toFixed(1) + ' ' + (32 + 26 * Math.sin(a)).toFixed(1); a += Math.PI / n; d += 'L' + (32 + 23 * Math.cos(a)).toFixed(1) + ' ' + (32 + 23 * Math.sin(a)).toFixed(1); }
    return '<path d="' + d + 'z" fill="' + c[0] + '" stroke="' + K + '" stroke-width="1.4" stroke-linejoin="round"/><circle cx="32" cy="32" r="18" fill="' + c[1] + '" stroke="' + K + '" stroke-width="1"/>';
  }
  var MOTIF = {
    kite: function () { return kite(32, 27, .95, '#e0533f', '#f2c230'); },
    rain: function () { return cloud(33, 27, 1, '#fff') + drop(26, 40, .9, '#4f9fd8') + drop(34, 42, .9, '#4f9fd8') + drop(41, 39, .8, '#4f9fd8'); },
    lantern: function () { return lantern(32, 31, 1, false); },
    snow: function () { return flake(32, 32, 1.5, '#3f8fb8'); },
    cny: function () { return lion(32, 33, 1.08); }
  };
  function sticker(id) { var c = COL[id] || COL.kite; return svg(scallop(c) + (MOTIF[id] ? MOTIF[id]() : '')); }
  // Home top-bar drawings, 96 x 32, light colours that read on the light and the dark bar. Each part in its own <g>, so
  // css/fest-season.css can let it drift without losing its own transform.
  var DECO = {
    kite: function () { return [kite(24, 12, .8, '#e0533f', '#f2c230') + '<path d="M24 26q10 3 18 1" fill="none" stroke="#9a8f80" stroke-width=".7"/>', kite(66, 10, .62, '#3f8fd0', '#bfe0f6') + '<path d="M66 21q8 4 16 2" fill="none" stroke="#9a8f80" stroke-width=".7"/>']; },
    rain: function () { return [cloud(30, 14, .9, '#eef4f8') + drop(22, 26, .6, '#4f9fd8') + drop(32, 28, .6, '#4f9fd8'), drop(60, 20, .7, '#4f9fd8') + drop(82, 18, .6, '#4f9fd8'), drop(72, 26, .6, '#4f9fd8')]; },
    lantern: function () { return ['<path d="M4 3q44 12 88 0" fill="none" stroke="#7a5a1c" stroke-width="1"/>' + lantern(26, 15, .7, true), lantern(50, 17, .8, true), lantern(74, 15, .7, true)]; },
    snow: function () { return [flake(18, 12, .9, '#5aa7c9'), flake(42, 20, .6, '#7fbfdc'), flake(64, 10, .8, '#5aa7c9'), flake(84, 22, .55, '#7fbfdc')]; },
    cny: function () { return ['<path d="M4 3q44 12 88 0" fill="none" stroke="#7a5a1c" stroke-width="1"/>' + lantern(14, 14, .6, true), cracker(36, 16, .9) + cracker(42, 18, .9), orange(56, 20, 1), packet(72, 18, .9), lantern(86, 13, .6, true)]; }
  };
  function deco(id) { return DECO[id] ? '<svg viewBox="0 0 96 32" aria-hidden="true" class="fsd-art">' + DECO[id]().map(function (p) { return '<g>' + p + '</g>'; }).join('') + '</svg>' : ''; }

  var ART = {};
  ['kite', 'rain', 'lantern', 'snow', 'cny'].forEach(function (id) { ART['season.fest.' + id] = function () { return sticker(id); }; });
  // Minesweeper Raindrops: a cell with a drop (the hazard) and one with an umbrella (the flag).
  ART['tiptoe.hazard.rain'] = function () {
    return svg('<rect x="6" y="14" width="24" height="24" rx="3" fill="#e9eef2" stroke="' + K + '" stroke-width="1.4"/><rect x="34" y="26" width="24" height="24" rx="3" fill="#cfd8df" stroke="' + K + '" stroke-width="1.4"/>' +
      drop(18, 27, 1.5, '#3f8fd0') + '<path d="M38 39a8 8 0 0 1 16 0z" fill="#e0533f" stroke="' + K + '" stroke-width="1.2"/><path d="M46 39v6a1.6 1.6 0 0 1-3.2 0" fill="none" stroke="' + K + '" stroke-width="1.2"/>');
  };
  // Chinese Chess Lantern River: the river band glows gold, two lanterns float on it.
  ART['xiangqi.board.lantern'] = function () {
    return svg('<rect x="6" y="6" width="52" height="52" rx="4" fill="#f6ead2" stroke="#b08a5a" stroke-width="2"/><rect x="7" y="27" width="50" height="10" fill="#ffd88a"/><rect x="7" y="29" width="50" height="6" fill="#ffe7b0"/>' +
      '<path d="M12 12h40M12 22h40M12 42h40M12 52h40M12 12v40M22 12v15M32 12v15M42 12v15M52 12v40M22 37v15M32 37v15M42 37v15M27 12l10 10M37 12 27 22" stroke="#8a6a3a" stroke-width="1.2" fill="none"/>' +
      lantern(22, 32, .42, true) + lantern(43, 32, .42, true));
  };
  // Gomoku Snowballs: a snowy white stone and a pine-blue stone with a snow cap.
  ART['gomoku.stones.snow'] = function () {
    return svg('<rect x="6" y="6" width="52" height="52" rx="3" fill="#eef5f8" stroke="#8aa4b0" stroke-width="1.5"/><path d="M6 22h52M6 38h52M22 6v52M38 6v52" stroke="#a9c0ca" stroke-width="1"/>' +
      '<circle cx="22" cy="23" r="10" fill="#2f4f6a" stroke="#1a2f40" stroke-width="1.2"/><path d="M13.5 19a9 9 0 0 1 17 0q-4 3-8.5 1.2T13.5 19z" fill="#fff"/>' +
      '<circle cx="39" cy="40" r="10" fill="#fdfeff" stroke="#8aa4b8" stroke-width="1.2"/><circle cx="35.5" cy="37" r="2.4" fill="#d6e8f3"/><circle cx="42" cy="43" r="1.6" fill="#d6e8f3"/>');
  };

  var X = { COL: COL, sticker: sticker, deco: deco, ART: ART, lantern: lantern, lion: lion, orange: orange, cracker: cracker, packet: packet };
  if (typeof module !== 'undefined' && module.exports) { module.exports = X; return; }
  root.OGCollectArt8 = X;
  var A = root.OGCollectArt;
  if (A && A.of) { var of = A.of; A.of = function (id) { return ART[id] ? ART[id]() : of(id); }; }
})(typeof window !== 'undefined' ? window : globalThis);
