// Linked games Phase 5.0 (v1.229.0) art: inline SVG previews for the Collection tiles, the item sheet, the in-game Looks
// rows and the week stickers. Strings only, no images, no rules. 64 x 64 each; a locked tile greys it with CSS.
//   OGCollectArt.of(id) -> '<svg ...>'   OGCollectArt.sticker(group) -> '<svg ...>'
(function (root) {
  'use strict';
  var K = '#3a3326';
  function svg(body) { return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ca">' + body + '</svg>'; }
  function disc(fill, ring, inner) { return '<circle cx="32" cy="33" r="22" fill="rgba(0,0,0,.16)"/><circle cx="32" cy="31" r="22" fill="' + fill + '" stroke="' + ring + '" stroke-width="3"/>' + (inner || ''); }
  function glyph(t, c, sz) { return '<text x="32" y="' + (31 + sz * 0.36) + '" text-anchor="middle" font-family="serif" font-weight="700" font-size="' + sz + '" fill="' + c + '">' + t + '</text>'; }
  // a little unit from above (Modern style): body, shoulders, a helmet
  function unit(c, cut) { return '<ellipse cx="32" cy="37" rx="13" ry="8" fill="' + c + '"/><circle cx="32" cy="28" r="9" fill="' + c + '"/><circle cx="32" cy="28" r="4.5" fill="' + cut + '"/><path d="M24 20l8-8 8 8" fill="none" stroke="' + c + '" stroke-width="3" stroke-linecap="round"/>'; }
  function grid(n, c, x0, y0, w) { var d = '', s = w / n, i; for (i = 0; i <= n; i++) d += 'M' + x0 + ' ' + (y0 + i * s) + 'h' + w + 'M' + (x0 + i * s) + ' ' + y0 + 'v' + w; return '<path d="' + d + '" stroke="' + c + '" stroke-width="1" fill="none"/>'; }
  function riverBoard(bg, edge, line, extra) {
    return '<rect x="6" y="6" width="52" height="52" rx="4" fill="' + bg + '" stroke="' + edge + '" stroke-width="2"/>' + (extra || '') +
      '<path d="M12 12h40M12 22h40M12 42h40M12 52h40M12 12v40M22 12v15M32 12v15M42 12v15M52 12v40M22 37v15M32 37v15M42 37v15M27 12l10 10M37 12 27 22" stroke="' + line + '" stroke-width="1.2" fill="none"/>';
  }
  function checker(a, b, extra) {
    var s = '<rect x="6" y="6" width="52" height="52" fill="' + a + '" stroke="#555" stroke-width="2"/>', i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) if ((i + j) % 2) s += '<rect x="' + (6 + i * 13) + '" y="' + (6 + j * 13) + '" width="13" height="13" fill="' + b + '"/>';
    return s + (extra || '');
  }
  function stone(cx, cy, r, black, ink) {
    var g = black ? '#1c1c1a' : '#f4f2ea';
    return '<circle cx="' + cx + '" cy="' + (cy + 1.2) + '" r="' + r + '" fill="rgba(0,0,0,.2)"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + g + '" stroke="' + (black ? '#000' : '#9a978c') + '" stroke-width="1"/>' +
      (ink ? '<path d="M' + (cx - r * .62) + ' ' + (cy - r * .2) + 'a' + r * .66 + ' ' + r * .66 + ' 0 1 0 ' + r * .5 + ' ' + -r * .45 + '" fill="none" stroke="' + (black ? '#c9b78a' : '#2a2a28') + '" stroke-width="' + r * .28 + '" stroke-linecap="round" opacity=".85"/>' : '<circle cx="' + (cx - r * .35) + '" cy="' + (cy - r * .35) + '" r="' + r * .3 + '" fill="#fff" opacity="' + (black ? '.25' : '.8') + '"/>');
  }
  function mancala(bg, pit, seed, edge) {
    var s = '<rect x="4" y="16" width="56" height="32" rx="14" fill="' + bg + '" stroke="' + edge + '" stroke-width="2"/>', i;
    for (i = 0; i < 3; i++) { s += '<circle cx="' + (22 + i * 10) + '" cy="26" r="4" fill="' + pit + '"/><circle cx="' + (22 + i * 10) + '" cy="38" r="4" fill="' + pit + '"/>'; }
    s += '<rect x="8" y="22" width="7" height="20" rx="3.5" fill="' + pit + '"/><rect x="49" y="22" width="7" height="20" rx="3.5" fill="' + pit + '"/>';
    return s + '<circle cx="21" cy="25" r="1.3" fill="' + seed + '"/><circle cx="23" cy="27" r="1.3" fill="' + seed + '"/><circle cx="41" cy="38" r="1.3" fill="' + seed + '"/><circle cx="52" cy="30" r="1.3" fill="' + seed + '"/>';
  }
  // Pip Rails: a small map card. Day sky or night sky, the world's land colour, a line with stops.
  var LAND = { my: '#9fc98a', wilds: '#b9b37a', shores: '#e0cf98', realms: '#c9d6de', vale: '#8fbf9f', kite: '#e9d9a6' };
  function map(w, night) {
    var sky = night ? '#2c3558' : '#cfe6f2', s = '<rect x="4" y="8" width="56" height="48" rx="5" fill="' + sky + '" stroke="' + K + '" stroke-width="1.6"/>';
    s += '<path d="M8 40c8-8 14-2 22-8s16-6 26 2v18H8z" fill="' + (night ? '#56607a' : LAND[w]) + '"/>';
    if (night) s += '<circle cx="48" cy="17" r="4" fill="#f3e2a0"/><circle cx="14" cy="16" r="1" fill="#fff"/><circle cx="24" cy="22" r="1" fill="#fff"/><circle cx="36" cy="14" r="1" fill="#fff"/>';
    else s += '<circle cx="48" cy="18" r="5" fill="#f6c94a"/>';
    s += '<path d="M12 48 24 40l10 5 12-9 8 4" fill="none" stroke="' + (night ? '#f0d27a' : '#c0392b') + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    return s + [[12, 48], [24, 40], [34, 45], [46, 36]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.4" fill="#fff" stroke="' + K + '" stroke-width="1.2"/>'; }).join('');
  }
  var DRY = '<path d="M14 30l1.4-3 3 -1 2.6 1.6.6 2.4z" fill="#d9ccb2" stroke="#b9a883" stroke-width=".8"/><path d="M44 46l2-2 2 2-2 2z" fill="#e7dcc4" stroke="#b9a883" stroke-width=".8"/><path d="M16 14l2-2 2 2-2 2z" fill="#e7dcc4" stroke="#b9a883" stroke-width=".8"/>';
  var ART = {
    'xiangqi.pieces.trad': function () { return svg(disc('#f6ecd2', '#b3201e', '<circle cx="32" cy="31" r="17" fill="none" stroke="#b3201e" stroke-width="1"/>' + glyph('帥', '#b3201e', 20))); },
    'xiangqi.pieces.modern': function () { return svg(disc('#fbf8f1', '#b3201e', unit('#b3201e', '#fbf8f1'))); },
    'xiangqi.pieces.lantern': function () { return svg(disc('#a5221b', '#d9a63a', '<circle cx="32" cy="31" r="17" fill="none" stroke="#e8c15a" stroke-width="1.2"/><ellipse cx="25" cy="22" rx="7" ry="3" fill="#fff" opacity=".22"/>' + glyph('帥', '#f0cf6a', 20))); },
    'xiangqi.pieces.papercut': function () { return svg(disc('#fffdf6', '#b3201e', '<g transform="translate(1.5 1.5)" opacity=".25">' + unit('#000', '#000') + '</g>' + unit('#c8281f', '#fffdf6') + '<path d="M22 44l4-3 3 3 3-3 3 3 3-3 4 3" fill="none" stroke="#c8281f" stroke-width="1.4"/>')); },
    'xiangqi.board.paper': function () { return svg(riverBoard('#f3e6c4', '#8a6a3a', '#5a4a2a', '<rect x="12" y="27" width="40" height="10" fill="#f3e6c4"/>')); },
    'xiangqi.board.meadow': function () { return svg(riverBoard('#e3ebcf', '#b9c79a', '#8f9c74', '<rect x="6" y="16" width="52" height="7" fill="#dbe5c3"/><rect x="6" y="41" width="52" height="7" fill="#dbe5c3"/><rect x="6" y="27" width="52" height="10" fill="#bcd8e2"/><circle cx="17" cy="47" r="2.4" fill="#c9d9a6"/><circle cx="47" cy="17" r="2.4" fill="#c9d9a6"/>')); },
    'xiangqi.board.dryplain': function () { return svg(riverBoard('#efe3c6', '#c8b48c', '#9a8660', '<rect x="6" y="27" width="52" height="10" fill="#cfe0e6"/>' + DRY)); },
    'chess.board.classic': function () { return svg(checker('#f3f1e8', '#b9c3cd')); },
    'chess.board.marble': function () { return svg(checker('#f4f1ec', '#b9b2a8', '<path d="M8 20c10-6 14 6 26 0s14-8 22-2M8 44c8 4 18-8 28-2s14 6 20 2" fill="none" stroke="#8d8578" stroke-width=".9" opacity=".7"/>')); },
    'gomoku.board.paper': function () { return svg('<rect x="6" y="6" width="52" height="52" rx="2" fill="#f3ead4" stroke="#6a6250" stroke-width="1.5"/>' + grid(5, '#6a6250', 10, 10, 44) + stone(32, 32, 6, true) + stone(43, 21, 6, false)); },
    'gomoku.board.bamboo': function () { return svg('<rect x="6" y="6" width="52" height="52" rx="2" fill="#e6d49a" stroke="#8a7a3a" stroke-width="1.5"/><path d="M6 17h52M6 28h52M6 39h52M6 50h52" stroke="#d4bf7a" stroke-width="4"/><path d="M16 6v52M40 6v52" stroke="#cdb46a" stroke-width="1" opacity=".6"/>' + grid(5, '#5e5020', 10, 10, 44) + stone(32, 32, 6, true) + stone(43, 21, 6, false)); },
    'gomoku.stones.classic': function () { return svg(stone(24, 32, 12, true) + stone(42, 32, 12, false)); },
    'gomoku.stones.ink': function () { return svg(stone(24, 32, 12, true, true) + stone(42, 32, 12, false, true)); },
    'animalchess.pieces.classic': function () { return svg(disc('#fbfaf4', '#b3201e', '<circle cx="32" cy="31" r="17" fill="none" stroke="#b3201e" stroke-width="1"/><path d="M22 30c2-8 18-8 20 0 0 6-4 10-10 10s-10-4-10-10z" fill="#b3201e"/><circle cx="27" cy="29" r="1.6" fill="#fff"/><circle cx="37" cy="29" r="1.6" fill="#fff"/>')); },
    'animalchess.pieces.paper': function () { return svg('<path d="M12 14l6-3 7 2 7-3 7 3 7-2 6 3 2 7-2 7 2 8-2 7 2 7-6 3-7-2-7 3-7-3-7 2-6-3-2-7 2-7-2-8 2-7z" fill="#f7d9c9" stroke="#b3201e" stroke-width="1.6"/><path d="M22 32c2-8 18-8 20 0 0 6-4 10-10 10s-10-4-10-10z" fill="#fffaf2" stroke="#b3201e" stroke-width="1.6"/><path d="M24 24l3-6 4 5M40 24l-3-6-4 5" fill="#fffaf2" stroke="#b3201e" stroke-width="1.4"/><circle cx="28" cy="31" r="1.5" fill="#b3201e"/><circle cx="36" cy="31" r="1.5" fill="#b3201e"/>'); },
    'mancala.board.paper': function () { return svg(mancala('#f8f8f6', '#dcdcd6', '#7a5a2e', '#111')); },
    'mancala.board.stone': function () { return svg(mancala('#b9b6ae', '#8e8a80', '#e9e4d6', '#5e5b54') + '<path d="M10 20l6 4M50 44l4-3M30 18l3 3" stroke="#8e8a80" stroke-width="1"/>'); }
  };
  ['my', 'wilds', 'shores', 'realms', 'vale', 'kite'].forEach(function (w) {
    ART['piprails.map.' + w] = function () { return svg(map(w, false)); };
    ART['piprails.map.' + w + 'b'] = function () { return svg(map(w, true)); };
  });
  // The 8 week stickers: a scalloped badge in the group's colour with its sign.
  var ST = {
    grids: ['#3d7cc9', '9'], pics: ['#4ea05c', '\u25a6'], maths: ['#e0a52a', '\u00f7'], word: ['#8a4fb8', 'W'],
    cards: ['#d8574b', '\u2665'], quick: ['#e07a2a', '\u26a1'], two: ['#2f6f7a', '\u2694'], adventure: ['#6a8a2a', '\u2691']
  };
  function sticker(g) {
    var c = ST[g] || ['#888', '?'], d = '', i, a, r;
    for (i = 0; i < 24; i++) { a = i * Math.PI / 12; r = i % 2 ? 25 : 28; d += (i ? 'L' : 'M') + (32 + Math.cos(a) * r).toFixed(1) + ' ' + (32 + Math.sin(a) * r).toFixed(1); }
    return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ca st-' + g + '"><path d="' + d + 'Z" fill="' + c[0] + '" stroke="' + K + '" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<circle cx="32" cy="32" r="18" fill="#fffaf0" stroke="' + K + '" stroke-width="1.4"/><circle cx="32" cy="32" r="14.5" fill="none" stroke="' + c[0] + '" stroke-width="1" stroke-dasharray="2 2"/>' +
      '<text x="32" y="38.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="17" fill="' + c[0] + '">' + c[1] + '</text></svg>';
  }
  // A title ribbon (sets).
  function ribbon(t) {
    return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ca"><path d="M6 24h52l-6 8 6 8H6l6-8z" fill="#e6ad1f" stroke="' + K + '" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 24v16h36V24z" fill="#f6d36a" stroke="' + K + '" stroke-width="1.2"/>' +
      '<text x="32" y="35.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="' + (String(t).length > 10 ? 5.6 : 7.5) + '" fill="' + K + '">' + String(t).replace(/[&<>"]/g, '') + '</text></svg>';
  }
  var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ca-lock"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  // v1.230.0 Phase 5.1: the 3 early modes (light art: they are adventure games). A paper card with the mode's mark and a
  // small clock hand ("sooner").
  function early(mark) {
    return svg('<rect x="10" y="10" width="44" height="44" rx="10" fill="#fff4c9" stroke="#c99a1e" stroke-width="2.5"/>' + mark +
      '<circle cx="47" cy="47" r="9" fill="#fff" stroke="#5a4310" stroke-width="2"/><path d="M47 41.5V47l3.6 2.4" fill="none" stroke="#5a4310" stroke-width="2" stroke-linecap="round"/>');
  }
  ART['bugpath.mode.early'] = function () { return early('<path d="M24 46V18" stroke="#3a2a10" stroke-width="3" stroke-linecap="round"/><path d="M25 19h15l-4 6 4 6H25z" fill="#2b5fa8"/>'); };
  ART['pipparade.mode.early'] = function () { return early('<path d="M20 40l12-22 12 22z" fill="#7a3fb0" stroke="#3a1a5a" stroke-width="2" stroke-linejoin="round"/><path d="M32 27v6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="37" r="1.8" fill="#fff"/>'); };
  ART['pipswap.mode.early'] = function () { return early('<path d="M18 44V24M40 44V24" stroke="#7a4f2a" stroke-width="4" stroke-linecap="round"/><path d="M18 26q11 8 22 0" fill="none" stroke="#d8574b" stroke-width="3"/><path d="M29 20l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" fill="#e6ad1f" stroke="#7a5a1c" stroke-width="1"/>'); };
  function of(id) {
    if (ART[id]) return ART[id]();
    var m = /^fest\.sticker\.([a-z]+)$/.exec(id);
    if (m) return sticker(m[1]);
    if (root.OGMasteryArt && /^dice\./.test(id)) { var ma = root.OGMasteryArt.of(id); if (ma) return ma; }   // v1.231.0 Pip Climb Mastery
    if (root.OGTownArt && /^avatar\./.test(id)) { var sl = id.split('.')[1], w = { hat: '', coat: '', badge: '' }; w[sl] = id; return root.OGTownArt.pip(w, {}); }
    return svg('<circle cx="32" cy="32" r="20" fill="#ddd"/>');
  }
  root.OGCollectArt = { of: of, sticker: sticker, ribbon: ribbon, LOCK: LOCK, STICKER: ST };
})(typeof window !== 'undefined' ? window : globalThis);
