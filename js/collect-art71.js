// Linked games Phase 7.1 (v1.234.0, offline-apps-design/linked-games/phase7-1/NOTES.md) art: tile pictures for the 3
// gated modes in adventure games (Pip Swap Calm Swap, Pip Climb Echo Tower, Pip Rails Long Trip). Strings only, no
// rules. Adds to OGCollectArt.of (js/collect-art.js, then js/collect-art7.js). A mode tile is a paper card with a blue
// corner tab, as in Phase 7. Light colours only: all three are light-only games.
(function (root) {
  'use strict';
  var A = root.OGCollectArt, K = '#2b2b29';
  function svg(body) { return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ca">' + body + '</svg>'; }
  function card(body) {
    return svg('<rect x="7" y="7" width="50" height="50" rx="9" fill="#fbf8ef" stroke="' + K + '" stroke-width="2"/>' + body +
      '<path d="M44 7h4a9 9 0 0 1 9 9v4z" fill="#2f63b3"/>');
  }
  // Pip Swap: two sewing buttons on felt, a loop (no end) over them: no move limit.
  function calm() {
    var btn = function (x, y, c) { return '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + c + '" stroke="' + K + '" stroke-width="1.6"/>' +
      '<circle cx="' + (x - 2.4) + '" cy="' + (y - 2.4) + '" r="1.3" fill="' + K + '"/><circle cx="' + (x + 2.4) + '" cy="' + (y - 2.4) + '" r="1.3" fill="' + K + '"/>' +
      '<circle cx="' + (x - 2.4) + '" cy="' + (y + 2.4) + '" r="1.3" fill="' + K + '"/><circle cx="' + (x + 2.4) + '" cy="' + (y + 2.4) + '" r="1.3" fill="' + K + '"/>'; };
    return card('<rect x="13" y="33" width="38" height="18" rx="4" fill="#cfe3c4" stroke="' + K + '" stroke-width="1.2" stroke-dasharray="2.2 2"/>' +
      btn(24, 42, '#e0533f') + btn(40, 42, '#3f7fd0') +
      '<path d="M32 22c-4-6-13-6-13 0s9 6 13 0 13-6 13 0-9 6-13 0z" fill="none" stroke="#6a4fb0" stroke-width="2.6" stroke-linejoin="round"/>');
  }
  // Pip Climb: a thin tower of 5 rooms, each a die face, a flag on top.
  function echo() {
    var b = '<path d="M22 54V20h20v34z" fill="#e9e1cf" stroke="' + K + '" stroke-width="1.8"/><path d="M22 20l10-7 10 7" fill="#b9a7d6" stroke="' + K + '" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M32 13V7.5" stroke="' + K + '" stroke-width="1.4"/><path d="M32 7.5h7l-2 2 2 2h-7z" fill="#e0533f"/>';
    for (var i = 0; i < 5; i++) {
      var y = 47 - i * 6.6;
      b += '<rect x="27" y="' + (y - 2.6) + '" width="10" height="5.2" rx="1.2" fill="' + (i < 3 ? '#fbf8ef' : '#d8cfe9') + '" stroke="' + K + '" stroke-width="1"/>';
      for (var d = 0; d <= i && d < 3; d++) b += '<circle cx="' + (29.5 + d * 2.5) + '" cy="' + y + '" r=".85" fill="' + K + '"/>';
    }
    b += '<path d="M14 30c3 0 3 4 6 4M50 30c-3 0-3 4-6 4M14 40c3 0 3 4 6 4M50 40c-3 0-3 4-6 4" fill="none" stroke="#8f7fc0" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>';
    return card(b);
  }
  // Pip Rails: a sun map and a moon map side by side, one line running through both.
  function trip() {
    return card('<rect x="11" y="20" width="20" height="26" rx="2" fill="#f6efd8" stroke="' + K + '" stroke-width="1.4"/>' +
      '<rect x="33" y="20" width="20" height="26" rx="2" fill="#2f3f6a" stroke="' + K + '" stroke-width="1.4"/>' +
      '<circle cx="17" cy="15" r="3.2" fill="#f0b43a"/><path d="M44 12.5a3.4 3.4 0 1 0 3.2 4.6 2.7 2.7 0 1 1-3.2-4.6z" fill="#e9c23a"/>' +
      '<path d="M14 40l6-9 7 3 6-6 7 4 9-8" fill="none" stroke="#e0533f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="14" cy="40" r="2.2" fill="#fbf8ef" stroke="' + K + '" stroke-width="1.2"/><circle cx="49" cy="24" r="2.2" fill="#fbf8ef" stroke="' + K + '" stroke-width="1.2"/>' +
      '<text x="21" y="52.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="5.5" fill="' + K + '">1</text>' +
      '<text x="43" y="52.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="5.5" fill="' + K + '">2</text>');
  }
  var ART = { 'pipswap.mode.calm': calm, 'dice.mode.echo': echo, 'piprails.mode.trip': trip };
  if (A && A.of && !A.of71) {
    var old = A.of;
    A.of = function (id) { return ART[id] ? ART[id]() : old(id); };
    A.of71 = true;
  }
  root.OGCollectArt71 = { ART: ART };
})(typeof window !== 'undefined' ? window : globalThis);
