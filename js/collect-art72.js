// Linked games Phase 7.2 (v1.236.0, offline-apps-design/linked-games/phase7-2/NOTES.md) art: tile pictures for Pip Swap
// World 8 The Attic Trunk and Bug Path Pantry Raid (places: a scene card, no tab) and Spider Red & Black (a mode: a paper
// card with the blue corner tab, as in Phase 7). Kite Coast uses the Pip Rails map art (js/collect-art.js). Strings only,
// no rules. Adds to OGCollectArt.of (after js/collect-art71.js). Light colours: the two places are light-only games.
(function (root) {
  'use strict';
  var A = root.OGCollectArt, K = '#2b2b29';
  function svg(body) { return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ca">' + body + '</svg>'; }
  function scene(bg, body) { return svg('<rect x="7" y="7" width="50" height="50" rx="9" fill="' + bg + '" stroke="' + K + '" stroke-width="2"/>' + body); }
  // Pip Swap: a wooden trunk on attic boards, its lid a little open, a button on the latch.
  function attic() {
    return scene('#efe4cc', '<path d="M8 46h48" stroke="#b08a5a" stroke-width="1.2"/><path d="M8 51h48" stroke="#b08a5a" stroke-width="1"/>' +
      '<path d="M44 10l6 6M41 10l9 9" stroke="#9a8f80" stroke-width=".8" opacity=".7"/>' +
      '<rect x="14" y="28" width="36" height="18" rx="2" fill="#a8683a" stroke="' + K + '" stroke-width="1.6"/>' +
      '<path d="M14 28l2-9h32l2 9z" fill="#c07c46" stroke="' + K + '" stroke-width="1.6" stroke-linejoin="round" transform="rotate(-6 14 28)"/>' +
      '<path d="M22 28v18M42 28v18" stroke="#6e4224" stroke-width="2"/>' +
      '<rect x="28.5" y="30" width="7" height="8" rx="1.5" fill="#e9c23a" stroke="' + K + '" stroke-width="1.2"/>' +
      '<circle cx="32" cy="34" r="2.2" fill="#3f7fd0" stroke="' + K + '" stroke-width=".8"/>' +
      '<circle cx="18" cy="15" r="1" fill="#fff8e0"/><circle cx="24" cy="12" r=".8" fill="#fff8e0"/><circle cx="30" cy="16" r=".7" fill="#fff8e0"/>');
  }
  // Bug Path: a pantry shelf with jars, a line of ants marching to a jam jar, a wave number flag.
  function pantry() {
    var ant = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="1.3" fill="' + K + '"/><circle cx="' + (x + 2.4) + '" cy="' + y + '" r="1.6" fill="' + K + '"/>'; };
    return scene('#f6ecd6', '<rect x="10" y="22" width="44" height="3" fill="#b08a5a" stroke="' + K + '" stroke-width="1"/>' +
      '<rect x="13" y="12" width="9" height="10" rx="2" fill="#e0533f" stroke="' + K + '" stroke-width="1.2"/><rect x="12" y="10.5" width="11" height="2.5" rx="1" fill="#f0e0b0" stroke="' + K + '" stroke-width="1"/>' +
      '<rect x="27" y="14" width="8" height="8" rx="2" fill="#f0b43a" stroke="' + K + '" stroke-width="1.2"/><rect x="26.2" y="12.5" width="9.6" height="2.2" rx="1" fill="#f0e0b0" stroke="' + K + '" stroke-width="1"/>' +
      '<rect x="40" y="11" width="10" height="11" rx="2" fill="#7fb86a" stroke="' + K + '" stroke-width="1.2"/>' +
      '<rect x="38" y="36" width="12" height="13" rx="3" fill="#b3201e" stroke="' + K + '" stroke-width="1.4"/><rect x="37" y="33.5" width="14" height="3.2" rx="1.2" fill="#f0e0b0" stroke="' + K + '" stroke-width="1"/>' +
      ant(12, 48) + ant(19, 45) + ant(26, 47) + ant(32, 44) +
      '<path d="M14 30v9" stroke="' + K + '" stroke-width="1.2"/><path d="M14 30h9l-2 2.5 2 2.5h-9z" fill="#3f7fd0"/>' +
      '<text x="18" y="34" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="5" fill="#fff">\u221e</text>');
  }
  // Spider: a run of three cards that alternates red, black, red; the blue mode tab.
  function two() {
    var card = function (x, y, c, t) { return '<rect x="' + x + '" y="' + y + '" width="17" height="23" rx="2.5" fill="#fff" stroke="' + K + '" stroke-width="1.3"/>' +
      '<text x="' + (x + 8.5) + '" y="' + (y + 15) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="10" fill="' + c + '">' + t + '</text>'; };
    return svg('<rect x="7" y="7" width="50" height="50" rx="9" fill="#fbf8ef" stroke="' + K + '" stroke-width="2"/>' +
      card(13, 13, '#c22a2a', '\u2665') + card(23, 21, K, '\u2660') + card(33, 29, '#c22a2a', '\u2666') +
      '<path d="M44 7h4a9 9 0 0 1 9 9v4z" fill="#2f63b3"/>');
  }
  var ART = { 'pipswap.map.attic': attic, 'bugpath.map.pantry': pantry, 'spider.mode.two': two };
  if (A && A.of && !A.of72) {
    var old = A.of;
    A.of = function (id) { return ART[id] ? ART[id]() : old(id); };
    A.of72 = true;
  }
  root.OGCollectArt72 = { ART: ART };
})(typeof window !== 'undefined' ? window : globalThis);
