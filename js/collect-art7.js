// Linked games Phase 7 (v1.233.0, offline-apps-design/linked-games/phase7/NOTES.md) art: tile pictures for the 3 gated
// modes (Chess Shuffled start, Sudoku Cross, Nonogram Pip pack). Strings only, no rules. Adds to OGCollectArt.of
// (js/collect-art.js, loaded first). A mode tile is a paper card with a blue corner tab (a mode, not a look).
(function (root) {
  'use strict';
  var A = root.OGCollectArt, K = '#2b2b29';
  function svg(body) { return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ca">' + body + '</svg>'; }
  function card(body) {
    return svg('<rect x="7" y="7" width="50" height="50" rx="9" fill="#fbf8ef" stroke="' + K + '" stroke-width="2"/>' + body +
      '<path d="M44 7h4a9 9 0 0 1 9 9v4z" fill="#2f63b3"/>');
  }
  // Chess: a back row of four pieces with two swap arrows over it.
  function chess() {
    var b = '<rect x="12" y="34" width="40" height="12" fill="#e8dcc0" stroke="' + K + '" stroke-width="1.2"/>';
    for (var i = 0; i < 4; i++) b += '<rect x="' + (12 + i * 10) + '" y="34" width="10" height="12" fill="' + (i % 2 ? '#b98a5a' : '#e8dcc0') + '"/>';
    b += '<path d="M15 32v-6h4v6zM25 32l2-9 2 9zM35 32v-8h2v2h1v-2h2v8z" fill="' + K + '"/><circle cx="27" cy="21.5" r="1.8" fill="' + K + '"/>' +
      '<path d="M44 32v-6a2.5 2.5 0 1 1 3 0v6z" fill="' + K + '"/>' +
      '<path d="M18 17c6-5 22-5 28 0" fill="none" stroke="#2f63b3" stroke-width="2.4" stroke-linecap="round"/><path d="M43 13.5l3.5 3.8-4.9 1" fill="none" stroke="#2f63b3" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M46 50c-6 3-22 3-28 0" fill="none" stroke="#c8322b" stroke-width="2.4" stroke-linecap="round"/><path d="M21 53.6l-3.4-3.7 4.8-1.1" fill="none" stroke="#c8322b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    return card(b);
  }
  // Sudoku: a 3 x 3 grid of boxes with both long diagonals tinted and a few digits.
  function sudoku() {
    var b = '<path d="M14 14L50 50" stroke="#e9c23a" stroke-width="9" stroke-linecap="round" opacity=".55"/><path d="M50 14L14 50" stroke="#e9c23a" stroke-width="9" stroke-linecap="round" opacity=".55"/>' +
      '<rect x="14" y="14" width="36" height="36" fill="none" stroke="' + K + '" stroke-width="2"/><path d="M26 14v36M38 14v36M14 26h36M14 38h36" stroke="' + K + '" stroke-width="1.2"/>';
    var dg = [[20, 23, '1'], [32, 35, '5'], [44, 47, '9'], [44, 23, '3'], [20, 47, '7']];
    dg.forEach(function (d) { b += '<text x="' + d[0] + '" y="' + d[1] + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="9" fill="' + K + '">' + d[2] + '</text>'; });
    return card(b);
  }
  // Nonogram: a pixel Pip (round, two eyes, a smile) on a small grid with clue marks.
  var PIP = ['..oooo..', '.oooooo.', 'oowoowoo', 'ookookoo', 'oooooooo', 'ookkkkoo', '.oooooo.', '..oooo..'];
  function nonogram() {
    var b = '<path d="M20 12v6M24 12v6M28 12v6M12 22h5M12 26h5M12 30h5" stroke="#7d7d76" stroke-width="1.4" stroke-linecap="round"/>', C = { o: '#e2802a', w: '#ffffff', k: K };
    PIP.forEach(function (row, y) {
      for (var x = 0; x < 8; x++) { var ch = row[x]; if (ch !== '.') b += '<rect x="' + (19 + x * 4) + '" y="' + (20 + y * 4) + '" width="4" height="4" fill="' + C[ch] + '"/>'; }
    });
    b += '<rect x="19" y="20" width="32" height="32" fill="none" stroke="' + K + '" stroke-width="1.2"/>';
    return card(b);
  }
  var ART = { 'chess.mode.shuffled': chess, 'sudoku.mode.cross': sudoku, 'nonogram.mode.pip': nonogram };
  if (A && A.of && !A.of7) {
    var old = A.of;
    A.of = function (id) { return ART[id] ? ART[id]() : old(id); };
    A.of7 = true;
  }
  root.OGCollectArt7 = { ART: ART };
})(typeof window !== 'undefined' ? window : globalThis);
