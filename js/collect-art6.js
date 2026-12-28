// Linked games Phase 6 (v1.232.0, offline-apps-design/linked-games/phase6/NOTES.md) art: tile pictures for the 8 card
// backs, the 3 UI-game looks (Word Wood tiles, Minesweeper Acorn hazards, Sudoku Graph paper) and the 4 frames.
// Strings only, no rules. Adds to OGCollectArt.of (js/collect-art.js, loaded first). BACKS is the one table of back
// colours and motifs: css/card-backs.css is made from it by tools/card-backs-css.js (light and dark).
//   OGCollectArt.of('cards.back.star') -> '<svg ...>'     OGCollectArt6.BACKS.star -> { a, b, da, db, m }
(function (root) {
  'use strict';
  // a: card colour, b: motif colour (light theme); da, db: the same in the dark theme. m: the motif in a 16 x 16 cell.
  var BACKS = {
    star: { name: 'Star', a: '#2c4a7c', b: '#f0c060', da: '#1f3558', db: '#c9a24a', m: '<path d="M8 2.6l1.5 3.2 3.4.4-2.5 2.3.7 3.4L8 10.2l-3.1 1.7.7-3.4-2.5-2.3 3.4-.4z"/>' },
    leaf: { name: 'Leaf', a: '#3f7a4a', b: '#d3e9bd', da: '#27492e', db: '#93b47e', m: '<path d="M3.5 12.5C3.5 6.5 7.5 3.5 12.5 3.5c0 5-3 9-9 9z"/><path d="M3.5 12.5l5-5" stroke="#3f7a4a" stroke-width="1" fill="none"/>' },
    durian: { name: 'Durian', a: '#5e7a2c', b: '#ead56a', da: '#3a4b1b', db: '#b7a64e', m: '<path d="M8 2.4l1.3 2 2.3-.7-.4 2.4 2.2 1-1.7 1.7 1 2.2-2.4-.1-.7 2.3-1.6-1.8-1.6 1.8-.7-2.3-2.4.1 1-2.2L2.6 7.1l2.2-1-.4-2.4 2.3.7z"/>' },
    crane: { name: 'Crane', a: '#b8322a', b: '#fff3e4', da: '#7a221d', db: '#e6d3bf', m: '<path d="M2.5 9.5L8 7l2-4.5 1 5 3 1-3 .6L8 13z"/>' },
    button: { name: 'Button', a: '#2f8a8a', b: '#f4e6c4', da: '#1e5757', db: '#c8b996', m: '<circle cx="8" cy="8" r="5"/><g fill="#2f8a8a"><circle cx="6.5" cy="6.5" r=".9"/><circle cx="9.5" cy="6.5" r=".9"/><circle cx="6.5" cy="9.5" r=".9"/><circle cx="9.5" cy="9.5" r=".9"/></g>' },
    lantern: { name: 'Lantern', a: '#9e252a', b: '#f2b84b', da: '#68181c', db: '#c6943a', m: '<rect x="7" y="2" width="2" height="1.6"/><ellipse cx="8" cy="8.2" rx="4.2" ry="4.6"/><rect x="6.6" y="12.6" width="2.8" height="1.6"/>' },
    kite: { name: 'Kite', a: '#3f7fb8', b: '#fff3c4', da: '#244a6e', db: '#d9c98e', m: '<path d="M8 1.6l3.6 4.2L8 10.4 4.4 5.8z"/><path d="M8 10.4q-1.6 1.6 0 2.6t0 2.4" stroke="#fff3c4" stroke-width=".9" fill="none"/>' },   // v1.239.0 Kite Week
    mandarin: { name: 'Mandarin', a: '#b3261e', b: '#f7a531', da: '#741915', db: '#c9862a', m: '<circle cx="8" cy="9" r="4.4"/><path d="M8 4.6q2.6-2.8 4.8-1.4-2 2.2-4.8 1.4z" fill="#7cc46a"/>' },   // v1.240.0 Chinese New Year
    thorn: { name: 'Thorn', a: '#5a3a7a', b: '#dcbdf2', da: '#3a2550', db: '#a78dc2', m: '<path d="M1 12c4-1 6-4 7-8 1 4 3 7 7 8-4 .3-6 1.4-7 3-1-1.6-3-2.7-7-3z"/>' },
    gold: { name: 'Gold', a: '#d4a136', b: '#fff0b8', da: '#9e7623', db: '#e8cd78', m: '<path d="M8 1.5l6.5 6.5L8 14.5 1.5 8z" fill="none" stroke-width="1.3" stroke="#fff0b8"/><circle cx="8" cy="8" r="1.6"/>' }
  };
  function svg(body) { return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ca">' + body + '</svg>'; }
  // One card, a bit turned, with the motif in a 2 x 3 grid and a cream rim.
  function backCard(n, dx, rot) {
    var x = BACKS[n], s = '<g transform="translate(' + (dx || 0) + ' 0) rotate(' + (rot || 0) + ' 32 32)"><rect x="15" y="8" width="34" height="48" rx="4" fill="' + x.a + '" stroke="#3a3326" stroke-width="1.6"/>' +
      '<rect x="18" y="11" width="28" height="42" rx="2.5" fill="none" stroke="#fbf8ef" stroke-width="1.6"/>', i, j;
    for (i = 0; i < 2; i++) for (j = 0; j < 3; j++) s += '<g transform="translate(' + (20 + i * 12) + ' ' + (14 + j * 12.5) + ') scale(.75)" fill="' + x.b + '">' + x.m + '</g>';
    return s + '</g>';
  }
  var ART = {};
  ART['cards.back.classic'] = function () {
    return svg('<rect x="15" y="8" width="34" height="48" rx="4" fill="#e8eef6" stroke="#3a3326" stroke-width="1.6"/><rect x="18" y="11" width="28" height="42" rx="2.5" fill="none" stroke="#2f5d9a" stroke-width="1.2"/>' +
      '<path d="M18 22l28-10M18 34l28-10M18 46l28-10M18 53l28-10" stroke="#2f5d9a" stroke-width="1.2" opacity=".55"/>');
  };
  Object.keys(BACKS).forEach(function (n) { ART['cards.back.' + n] = function () { return svg(backCard(n, 0, -4)); }; });
  // Word Wood tiles: three letter tiles in light wood.
  ART['word.tiles.classic'] = function () {
    return svg([10, 26, 42].map(function (x, i) { return '<rect x="' + x + '" y="20" width="13" height="16" rx="1.5" fill="#fff" stroke="#3a3326" stroke-width="1.5"/><text x="' + (x + 6.5) + '" y="32" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="10" fill="#3a3326">' + 'PIP'[i] + '</text>'; }).join('') +
      '<rect x="10" y="42" width="45" height="8" rx="2" fill="#d6d3cc"/>');
  };
  ART['word.tiles.wood'] = function () {
    return svg([10, 26, 42].map(function (x, i) {
      return '<rect x="' + x + '" y="20" width="13" height="16" rx="2.5" fill="#e9c58f" stroke="#7a4f2a" stroke-width="1.5"/><path d="M' + (x + 2) + ' 25q4 1.5 9 0M' + (x + 2) + ' 31q4 -1.5 9 0" stroke="#c99a5e" stroke-width=".8" fill="none"/>' +
        '<text x="' + (x + 6.5) + '" y="32" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="10" fill="#4a2e14">' + 'PIP'[i] + '</text>';
    }).join('') + '<rect x="10" y="42" width="45" height="8" rx="3" fill="#d9b07a" stroke="#7a4f2a" stroke-width="1"/>');
  };
  // Minesweeper: the hazard star (classic) and the acorn with a leaf flag.
  var ACORN = '<path d="M5 10.5c0-1.6 1.6-2.6 7-2.6s7 1 7 2.6c0 .9-1 1.3-7 1.3s-7-.4-7-1.3z" fill="#8a5a2b"/><path d="M6.3 11.6c.3 5.2 2.7 8.6 5.7 9.4 3-.8 5.4-4.2 5.7-9.4z" fill="#d9963f"/><path d="M12 7.9V5.2" stroke="#5a3a1c" stroke-width="1.6" stroke-linecap="round"/>';
  var LEAF = '<path d="M7.5 20.5V4" stroke="#5a3a1c" stroke-width="2" stroke-linecap="round"/><path d="M8.5 4.5c6 0 9.5 2.5 9.5 5.5-3 1.8-6.5 2-9.5 1.5z" fill="#5d9c3e"/>';
  ART['tiptoe.hazard.classic'] = function () {
    return svg('<rect x="8" y="8" width="48" height="48" rx="4" fill="#fff" stroke="#3a3326" stroke-width="1.5"/><g transform="translate(14 14) scale(1.5)"><g fill="none" stroke="#3a3326" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></g><circle cx="12" cy="12" r="4.6" fill="#3a3326"/></g>');
  };
  ART['tiptoe.hazard.acorn'] = function () {
    return svg('<rect x="6" y="10" width="26" height="26" rx="3" fill="#fff" stroke="#3a3326" stroke-width="1.5"/><rect x="32" y="28" width="26" height="26" rx="3" fill="#e4e1d8" stroke="#3a3326" stroke-width="1.5"/>' +
      '<g transform="translate(5 9) scale(1.15)">' + ACORN + '</g><g transform="translate(31 27) scale(1.1)">' + LEAF + '</g>');
  };
  // Sudoku: plain paper and Graph paper (a soft blue grid in each cell).
  function sgrid(extra) {
    var s = '<rect x="8" y="8" width="48" height="48" fill="#fff" stroke="#3a3326" stroke-width="2"/>' + (extra || ''), i;
    for (i = 1; i < 3; i++) s += '<path d="M' + (8 + i * 16) + ' 8v48M8 ' + (8 + i * 16) + 'h48" stroke="#3a3326" stroke-width="1.2"/>';
    return s + '<text x="16" y="21" text-anchor="middle" font-family="serif" font-weight="700" font-size="10" fill="#3a3326">7</text><text x="48" y="37" text-anchor="middle" font-family="serif" font-weight="700" font-size="10" fill="#2f5d9a">3</text>';
  }
  ART['sudoku.paper.plain'] = function () { return svg(sgrid('')); };
  ART['sudoku.paper.graph'] = function () {
    var g = '', i;
    for (i = 1; i < 12; i++) if (i % 4) g += 'M' + (8 + i * 4) + ' 8v48M8 ' + (8 + i * 4) + 'h48';
    return svg(sgrid('<rect x="8" y="8" width="48" height="48" fill="#f3f8fd"/><path d="' + g + '" stroke="#9cc2e6" stroke-width=".6"/>'));
  };
  // v1.244.0 Chalk board: a green board with chalk lines and digits.
  ART['sudoku.paper.chalk'] = function () {
    var s = '<rect x="6" y="6" width="52" height="52" rx="3" fill="#8a5a2b"/><rect x="9" y="9" width="46" height="46" fill="#2f4f3e"/>', i;
    for (i = 1; i < 3; i++) s += '<path d="M' + (9 + i * 15.3) + ' 10v44M10 ' + (9 + i * 15.3) + 'h44" stroke="#e8efe6" stroke-width="1.1" opacity=".75"/>';
    return svg(s + '<text x="16.5" y="21" text-anchor="middle" font-family="serif" font-weight="700" font-size="10" fill="#f4f6ef">7</text><text x="47.5" y="37" text-anchor="middle" font-family="serif" font-size="10" fill="#f3e3a0">3</text>');
  };
  // Frames: your Pip in the frame (js/town-art.js draws the ring behind Pip). Without town-art: the ring alone.
  function frameArt(n) {
    var T = root.OGTownArt;
    if (T && T.pip) return T.pip({ hat: '', coat: '', badge: '', frame: n === 'none' ? '' : 'passport.frame.' + n }, { cls: 'ca' });
    return svg('<circle cx="32" cy="32" r="24" fill="none" stroke="#999" stroke-width="5"/>');
  }
  ['none', 'klsentral', 'cards', 'board', 'globe'].forEach(function (n) { ART['passport.frame.' + n] = function () { return frameArt(n); }; });

  var X = { BACKS: BACKS, ART: ART };
  if (typeof module !== 'undefined' && module.exports) { module.exports = X; return; }
  root.OGCollectArt6 = X;
  var A = root.OGCollectArt;
  if (A && A.of && !A.of6) {
    var old = A.of;
    A.of = function (id) { return ART[id] ? ART[id]() : old(id); };
    A.of6 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
