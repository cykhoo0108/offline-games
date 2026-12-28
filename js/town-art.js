// Pip Town and Pip avatar art (v1.228.0, Linked games Phase 4). Inline SVG strings only, no images, no rules: the
// Town page (js/town-ui.js), the Home card (js/menu/town-card.js) and the mocks draw with it. Light colours only
// (Pip Town is an art-led page: light mode only). A building is 80 x 112 (y -16 to 96, room for a flag) with the ground at y 88; Pip is 64 x 72.
//   OGTownArt.building(kind, stage 0-3, { ink, roof, glyph, ready })   OGTownArt.pip({ hat, coat, badge }, { wave })
(function (root) {
  'use strict';
  var K = '#3a3326', W = '#f6eedb', WIN = '#cfd8dc', LIT = '#ffd25e', SW = 'stroke="' + K + '" stroke-width="1.6" stroke-linejoin="round"';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function r(x, y, w, h, f, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" ' + SW + (extra || '') + '/>'; }
  function p(d, f, extra) { return '<path d="' + d + '" fill="' + f + '" ' + SW + (extra || '') + '/>'; }
  // A window: lit (warm, with a soft glow) or plain.
  function win(x, y, w, h, lit) {
    return (lit ? '<rect x="' + (x - 2) + '" y="' + (y - 2) + '" width="' + (w + 4) + '" height="' + (h + 4) + '" rx="3" fill="' + LIT + '" opacity=".35"/>' : '') +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1" fill="' + (lit ? LIT : WIN) + '" stroke="' + K + '" stroke-width="1.2"/>';
  }
  function sign(x, y, glyph, ink) {
    var g = String(glyph || '?');
    return '<rect x="' + (x - 9) + '" y="' + (y - 7) + '" width="18" height="13" rx="2" fill="#fffaf0" stroke="' + K + '" stroke-width="1.2"/>' +
      '<text x="' + x + '" y="' + (y + 3) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="' + (g.length > 1 ? 7 : 9) + '" fill="' + ink + '">' + esc(g) + '</text>';
  }
  function door(x, y, w, h, c) { return '<path d="M' + x + ' ' + (y + h) + 'V' + (y + w / 2) + 'a' + w / 2 + ' ' + w / 2 + ' 0 0 1 ' + w + ' 0V' + (y + h) + 'z" fill="' + c + '" ' + SW + '/>'; }

  // The 8 kinds. Each returns { body, top } (top: the roof point for the flag, x and y).
  var KINDS = {
    tower: function (o, lit) {
      var s = p('M22 88V30h36v58z', W) + p('M18 32 40 8l22 24z', o.roof);
      for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) s += win(26 + j * 10, 36 + i * 10, 7, 6, lit && (i + j) % 2 === 0 || lit && i === 0);
      return { body: s + door(34, 76, 12, 12, o.roof) + sign(40, 26, o.glyph, o.ink), top: [40, 8] };
    },
    gallery: function (o, lit) {
      var s = p('M8 88V48h64v40z', W) + p('M4 50 40 30l36 20z', o.roof) + r(4, 48, 72, 4, o.roof);
      s += '<rect x="26" y="56" width="28" height="18" fill="#fffaf0" stroke="' + K + '" stroke-width="1.6"/><path d="M29 71l7-8 5 5 4-4 6 7z" fill="' + o.ink + '" opacity=".75"/><circle cx="47" cy="61" r="2.2" fill="' + (lit ? LIT : '#e6c766') + '"/>';
      s += win(12, 58, 9, 10, lit) + win(59, 58, 9, 10, lit) + door(35, 77, 10, 11, o.roof);
      return { body: s + sign(40, 42, o.glyph, o.ink), top: [40, 30] };
    },
    school: function (o, lit) {
      var s = p('M10 88V46h60v42z', W) + p('M6 48 40 26l34 22z', o.roof) + r(33, 12, 14, 16, W) + p('M31 13 40 4l9 9z', o.roof);
      s += '<circle cx="40" cy="20" r="3" fill="' + (lit ? LIT : '#e6c766') + '" stroke="' + K + '" stroke-width="1"/>';
      s += win(15, 54, 10, 10, lit) + win(55, 54, 10, 10, lit) + win(15, 70, 10, 10, lit) + win(55, 70, 10, 10, lit) + door(33, 70, 14, 18, o.roof);
      return { body: s + sign(40, 40, o.glyph, o.ink), top: [40, 4] };
    },
    library: function (o, lit) {
      var s = p('M8 88V44h64v44z', W) + p('M4 46 40 24l36 22z', o.roof) + r(6, 84, 68, 4, '#e7dcc2');
      for (var i = 0; i < 4; i++) s += r(12 + i * 18, 50, 6, 34, '#fffaf0');
      s += win(20, 56, 8, 14, lit) + win(52, 56, 8, 14, lit) + door(35, 70, 10, 14, o.roof);
      s += '<path d="M33 58h14v8H33z" fill="' + o.ink + '" opacity=".8"/><path d="M40 58v8" stroke="#fff" stroke-width="1"/>';
      return { body: s + sign(40, 39, o.glyph, o.ink), top: [40, 24] };
    },
    cardhouse: function (o, lit) {
      var s = p('M6 88 22 54 38 88z', '#fffaf0') + p('M42 88 58 54 74 88z', '#fffaf0') + p('M20 54h40', 'none') + p('M24 54 40 22 56 54z', '#fffaf0');
      s += p('M14 88 22 70 30 88z', o.roof, ' opacity=".9"') + p('M50 88 58 70 66 88z', o.roof, ' opacity=".9"');
      s += win(35, 40, 10, 9, lit) + '<text x="22" y="66" text-anchor="middle" font-size="9" fill="#c0392b">\u2665</text><text x="58" y="66" text-anchor="middle" font-size="9" fill="' + K + '">\u2660</text>';
      return { body: s + sign(40, 60, o.glyph, o.ink), top: [40, 22] };
    },
    arcade: function (o, lit) {
      var s = p('M8 88V40h64v48z', W) + r(6, 34, 68, 8, o.roof);
      for (var i = 0; i < 8; i++) s += '<path d="M' + (8 + i * 8) + ' 52l4 -10h8l-4 10z" fill="' + (i % 2 ? '#fffaf0' : o.roof) + '" stroke="' + K + '" stroke-width="1"/>';
      s += win(14, 58, 22, 18, lit) + door(46, 62, 16, 26, o.roof);
      s += '<circle cx="25" cy="67" r="4" fill="' + (lit ? '#ff7aa2' : '#d7a2b2') + '" stroke="' + K + '" stroke-width="1"/>';
      return { body: s + sign(40, 28, o.glyph, o.ink), top: [40, 18] };
    },
    keep: function (o, lit) {
      var s = p('M14 88V40h52v48z', '#e9e2cf') + p('M14 40v-8h8v6h8v-6h8v6h4v-6h8v6h8v-6h8v8z', '#e9e2cf');
      s += p('M30 30V14h20v16z', '#e9e2cf') + p('M27 15 40 2l13 13z', o.roof);
      s += win(36, 18, 8, 8, lit) + win(20, 50, 8, 12, lit) + win(52, 50, 8, 12, lit) + door(32, 66, 16, 22, o.roof);
      return { body: s + sign(40, 46, o.glyph, o.ink), top: [40, 2] };
    },
    hall: function (o, lit) {
      var s = p('M8 88V50h64v38z', W) + p('M14 50a26 22 0 0 1 52 0z', o.roof);
      for (var i = 0; i < 8; i++) s += '<rect x="' + (8 + i * 8) + '" y="82" width="8" height="6" fill="' + (i % 2 ? K : '#fffaf0') + '"/>';
      s += r(8, 82, 64, 6, 'none') + win(14, 58, 10, 14, lit) + win(56, 58, 10, 14, lit) + door(33, 60, 14, 22, o.roof);
      return { body: s + sign(40, 40, o.glyph, o.ink), top: [40, 28] };
    }
  };
  // The extras of Lit (a lamp and a flower box) and Flag (a pennant in the game's ink with its glyph).
  function lamp() {
    return '<path d="M74 88V64" stroke="' + K + '" stroke-width="1.8"/><circle cx="74" cy="62" r="7" fill="' + LIT + '" opacity=".35"/>' +
      '<rect x="70.5" y="58" width="7" height="6" rx="1.5" fill="' + LIT + '" stroke="' + K + '" stroke-width="1.2"/>';
  }
  function flowers() {
    return '<rect x="0" y="83" width="12" height="5" rx="1" fill="#b07a4a" stroke="' + K + '" stroke-width="1"/>' +
      '<circle cx="3" cy="81" r="2" fill="#e85d75"/><circle cx="7" cy="80" r="2" fill="#f2c230"/><circle cx="10" cy="81.5" r="1.8" fill="#e85d75"/>';
  }
  function flag(top, ink) {
    var x = top[0], y = top[1];
    return '<g class="tw-flag"><path d="M' + x + ' ' + y + 'v-14" stroke="' + K + '" stroke-width="1.6"/><path class="tw-pen" d="M' + x + ' ' + (y - 14) + 'h16l-4 4 4 4h-16z" fill="' + ink + '" stroke="' + K + '" stroke-width="1.2" stroke-linejoin="round"/></g>';
  }
  // An empty lot: a dashed plot and a sign. ready: the stamp is held, so the sign is in the game's ink with a plus.
  function lot(o) {
    var c = o.ready ? o.ink : '#a59f8f';
    return '<rect x="8" y="70" width="64" height="18" rx="3" fill="#efe6cf" stroke="' + (o.ready ? o.ink : '#b7b09e') + '" stroke-width="1.4" stroke-dasharray="4 3"/>' +
      '<path d="M40 88V62" stroke="' + K + '" stroke-width="1.6"/>' +
      '<rect x="26" y="48" width="28" height="16" rx="2" fill="#fffaf0" stroke="' + c + '" stroke-width="1.6"/>' +
      '<text x="40" y="60" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="' + (String(o.glyph).length > 1 ? 8 : 10) + '" fill="' + c + '">' + esc(o.glyph) + '</text>' +
      (o.ready ? '<circle cx="54" cy="48" r="6" fill="' + o.ink + '" stroke="#fff" stroke-width="1.5"/><path d="M54 45v6M51 48h6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>' : '');
  }
  function building(kind, stage, o) {
    o = o || {};
    var f = KINDS[kind] || KINDS.tower, s = '<svg viewBox="0 -16 80 112" class="tw-b tw-s' + stage + '" aria-hidden="true">';
    s += '<ellipse cx="40" cy="89" rx="38" ry="4" fill="#cfe0b0"/>';
    if (!stage) return s + lot(o) + '</svg>';
    var b = f(o, stage >= 2);
    s += b.body;
    if (stage >= 2) s += lamp() + flowers();
    if (stage >= 3) s += flag(b.top, o.ink);
    return s + '</svg>';
  }

  // ---- Pip: a round cream pip with dot eyes, rosy cheeks and small feet. Coat under the hat, badge on the coat.
  var CLIP = '<clipPath id="PIDb"><circle cx="32" cy="42" r="20"/></clipPath>';
  var HAT = {
    beanie: '<path d="M14 30a18 15 0 0 1 36 0z" fill="#d8433b" ' + SW + '/><rect x="12.5" y="27" width="39" height="6" rx="3" fill="#b23229" ' + SW + '/><circle cx="32" cy="14" r="4" fill="#fffaf0" ' + SW + '/>',
    party: '<path d="M22 28 32 2l10 26z" fill="#6bb3e8" ' + SW + '/><path d="M25 20h14M28 12h8" stroke="#f2c230" stroke-width="2.4"/><circle cx="32" cy="2.5" r="3" fill="#e85d75" ' + SW + '/>',
    knight: '<path d="M14 32V22a18 16 0 0 1 36 0v10z" fill="#b8bcc4" ' + SW + '/><path d="M18 26h28" stroke="' + K + '" stroke-width="2.4" stroke-linecap="round"/><path d="M32 6c6-6 14-4 16 2-6-1-10 0-14 4z" fill="#d8433b" ' + SW + '/>',
    chef: '<path d="M18 30V20a7 7 0 0 1 4-12 8 8 0 0 1 14-2 7 7 0 0 1 10 4 6 6 0 0 1 0 10v10z" fill="#fffdf7" ' + SW + '/><path d="M18 26h28" stroke="' + K + '" stroke-width="1.2"/>',
    banner: '<path d="M15 30a17 13 0 0 1 34 0z" fill="#2f6fc0" ' + SW + '/><path d="M12 30h40" stroke="' + K + '" stroke-width="2.2" stroke-linecap="round"/><path d="M40 18V2" stroke="' + K + '" stroke-width="1.4"/><path d="M40 2h12l-3 4 3 4H40z" fill="#f2c230" ' + SW + '/>',
    wizard: '<path d="M10 30c6-3 38-3 44 0-4 3-40 3-44 0z" fill="#6a3d9a" ' + SW + '/><path d="M20 29 34 0l10 29z" fill="#7d4fb0" ' + SW + '/><path d="M33 14l1.4 3 3 .4-2.2 2 .6 3-2.8-1.5-2.8 1.5.6-3-2.2-2 3-.4z" fill="#f2c230"/>',
    // v1.239.0 Phase 8 festival pieces (Kite Week, Rain Week)
    kite: '<path d="M14 30a18 14 0 0 1 36 0z" fill="#3f8fd0" ' + SW + '/><path d="M12 30h26" stroke="' + K + '" stroke-width="2.4" stroke-linecap="round"/><path d="M38 28l14 3" stroke="' + K + '" stroke-width="2.4" stroke-linecap="round"/><path d="M32 4l6 7-6 8-6-8z" fill="#e0533f" ' + SW + '/><path d="M32 4l6 7h-6z" fill="#f2c230"/><path d="M32 19v4" stroke="' + K + '" stroke-width="1.2"/>',
    umbrella: '<path d="M8 26a24 18 0 0 1 48 0q-4-3-8 0-4-3-8 0-4-3-8 0-4-3-8 0-4-3-8 0-4-3-8 0z" fill="#e0533f" ' + SW + '/><path d="M20 26q6-14 12-18 6 4 12 18" fill="none" stroke="#a8322a" stroke-width="1"/><path d="M32 8V3" stroke="' + K + '" stroke-width="2" stroke-linecap="round"/><path d="M14 28v4M50 28v4" stroke="#4f9fd8" stroke-width="1.6" stroke-linecap="round"/>',
    // v1.240.0 Chinese New Year: a lion dance head (red, gold trim, white fur brows, big eyes, a gold horn)
    lion: '<path d="M11 31a21 19 0 0 1 42 0z" fill="#d8433b" ' + SW + '/><path d="M10 31h44" stroke="#f2c230" stroke-width="4" stroke-linecap="round"/><path d="M10 31h44" stroke="' + K + '" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<path d="M17 21q6-6 12-2M47 21q-6-6-12-2" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="3.6" fill="#fff" ' + SW + '/><circle cx="40" cy="24" r="3.6" fill="#fff" ' + SW + '/>' +
      '<circle cx="24.4" cy="24.6" r="1.6" fill="' + K + '"/><circle cx="40.4" cy="24.6" r="1.6" fill="' + K + '"/><circle cx="32" cy="10" r="3.4" fill="#f2c230" ' + SW + '/><path d="M28 16h8" stroke="#f2c230" stroke-width="2" stroke-linecap="round"/>',
  };
  var COAT = {
    rain: '<g clip-path="url(#PIDb)"><rect x="8" y="48" width="48" height="20" fill="#f2c230"/><path d="M32 48v20" stroke="' + K + '" stroke-width="1.2"/><circle cx="35" cy="53" r="1.3" fill="' + K + '"/><circle cx="35" cy="59" r="1.3" fill="' + K + '"/></g><path d="M13.8 48h36.4" stroke="' + K + '" stroke-width="1.6"/><path d="M25 48l7 5 7-5" fill="#e0ad1c" ' + SW + '/>',
    lab: '<g clip-path="url(#PIDb)"><rect x="8" y="48" width="48" height="20" fill="#fffdf7"/><path d="M32 48v20" stroke="' + K + '" stroke-width="1.2"/><rect x="38" y="52" width="7" height="6" fill="none" stroke="' + K + '" stroke-width="1"/><path d="M40 50v4" stroke="#2f6fc0" stroke-width="1.6"/></g><path d="M13.8 48h36.4" stroke="' + K + '" stroke-width="1.6"/><path d="M26 48l6 6 6-6" fill="#dfe8ee" ' + SW + '/>',
    vest: '<g clip-path="url(#PIDb)"><rect x="8" y="48" width="48" height="20" fill="#c0392b"/><text x="22" y="59" font-size="7" fill="#fff">\u2660</text><text x="38" y="59" font-size="7" fill="#fff">\u2665</text></g><path d="M13.8 48h36.4" stroke="' + K + '" stroke-width="1.6"/><path d="M27 48l5 7 5-7" fill="#fffdf7" ' + SW + '/>',
    cape: '<g clip-path="url(#PIDb)"><rect x="8" y="48" width="48" height="20" fill="#3f9a4f"/></g><path d="M13.8 48h36.4" stroke="' + K + '" stroke-width="1.6"/><circle cx="32" cy="49" r="2.6" fill="#f2c230" ' + SW + '/>',
    sailor: '<g clip-path="url(#PIDb)"><rect x="8" y="48" width="48" height="20" fill="#24457a"/><path d="M8 58h48" stroke="#fff" stroke-width="1.6"/></g><path d="M13.8 48h36.4" stroke="' + K + '" stroke-width="1.6"/><path d="M22 48l10 8 10-8" fill="#fffdf7" ' + SW + '/><path d="M24 49.5l8 6 8-6" fill="none" stroke="#24457a" stroke-width="1"/>',
    snow: '<g clip-path="url(#PIDb)"><rect x="8" y="48" width="48" height="20" fill="#f4f9fc"/><path d="M8 54h48M8 60h48" stroke="#bcd6e4" stroke-width="1.2"/><path d="M32 48v20" stroke="' + K + '" stroke-width="1.2"/></g><path d="M13.8 48h36.4" stroke="' + K + '" stroke-width="1.6"/><path d="M14 48q18 6 36 0" fill="none" stroke="#5aa7c9" stroke-width="3" stroke-linecap="round"/>'
  };
  var BADGE = {
    penny: '<circle cx="0" cy="0" r="4.6" fill="#d9a63a" stroke="#7a5a1c" stroke-width="1.2"/><circle cx="0" cy="0" r="1.4" fill="#3a2a10"/>',
    daily: '<circle cx="0" cy="0" r="4.6" fill="#2f6fc0" stroke="#173a66" stroke-width="1.2"/><path d="M-2.2 0l1.6 1.8L2.4-1.8" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>',
    stamp: '<rect x="-4.4" y="-4.4" width="8.8" height="8.8" fill="#fffaf0" stroke="#b8322a" stroke-width="1.2" stroke-dasharray="1.6 1"/><circle cx="0" cy="0" r="2.2" fill="none" stroke="#b8322a" stroke-width="1"/>',
    gold: '<path d="M0-5l1.5 3.2 3.4.4-2.5 2.3.7 3.4L0 2.6-3.1 4.3l.7-3.4-2.5-2.3 3.4-.4z" fill="#e6ad1f" stroke="#7a5a1c" stroke-width="1"/>',
    brick: '<rect x="-4.6" y="-3.4" width="9.2" height="6.8" rx="1" fill="#d9773a" stroke="#7a3a14" stroke-width="1.2"/><path d="M-4.6 0h9.2M0-3.4V0" stroke="#7a3a14" stroke-width=".8"/>',
    lantern: '<path d="M0-6v1.4" stroke="#3a3326" stroke-width=".8"/><ellipse cx="0" cy="0" rx="3.8" ry="4.2" fill="#d8433b" stroke="#6e1a12" stroke-width="1"/><path d="M-2.4-4.6h4.8M-2.4 4.6h4.8" stroke="#e6ad1f" stroke-width="1.4"/><path d="M0-4v8" stroke="#8e2018" stroke-width=".6"/>'
  };
  // v1.232.0 Linked games Phase 6: frames, a ring behind Pip (centre 32 40, radius 27). Looks only. Light colours.
  function ringDots(n, r, body) { var s = '', i, a; for (i = 0; i < n; i++) { a = (i / n) * Math.PI * 2 - Math.PI / 2; s += '<g transform="translate(' + (32 + r * Math.cos(a)).toFixed(1) + ' ' + (40 + r * Math.sin(a)).toFixed(1) + ')">' + body(i) + '</g>'; } return s; }
  var SUITS = ['M0-3.6C-1.4-1.6-3.4-.4-3.4 1.2a1.6 1.6 0 0 0 2.8 1L-1.2 3.6h2.4L.6 2.2a1.6 1.6 0 0 0 2.8-1C3.4-.4 1.4-1.6 0-3.6z', 'M0 3.4C-1-2.2-3.6-1.6-3.6-.8a1.8 1.8 0 0 1 3.6-1.2 1.8 1.8 0 0 1 3.6 1.2C3.6 1.6 1 2.2 0 3.4z', 'M0-3.6L2.8 0 0 3.6-2.8 0z', 'M0-3.4a1.4 1.4 0 1 1 0 .1zM-1.9-.2a1.4 1.4 0 1 1 0 .1zM1.9-.2a1.4 1.4 0 1 1 0 .1zM-.5 0h1l.6 3.6h-2.2z'];
  var FRAME = {
    klsentral: function () {
      return '<circle cx="32" cy="40" r="27" fill="#eef1f4"/><circle cx="32" cy="40" r="27" fill="none" stroke="#6a6f78" stroke-width="5.5"/>' +
        '<circle cx="32" cy="40" r="27" fill="none" stroke="#b9a07a" stroke-width="5.5" stroke-dasharray="1.6 3.2"/><circle cx="32" cy="40" r="29.4" fill="none" stroke="#3a3326" stroke-width="1"/><circle cx="32" cy="40" r="24.6" fill="none" stroke="#3a3326" stroke-width="1"/>' +
        '<g transform="translate(55 22) rotate(48)"><rect x="-6" y="-3.6" width="12" height="7.2" rx="2" fill="#d8574b" stroke="#3a3326" stroke-width="1"/><rect x="-3.6" y="-2" width="3" height="2.4" fill="#fff"/><rect x="1" y="-2" width="3" height="2.4" fill="#fff"/></g>';
    },
    cards: function () {
      return '<circle cx="32" cy="40" r="27" fill="#e3efe4"/><circle cx="32" cy="40" r="27" fill="none" stroke="#2f7a4f" stroke-width="6"/><circle cx="32" cy="40" r="29.6" fill="none" stroke="#3a3326" stroke-width="1"/><circle cx="32" cy="40" r="24.4" fill="none" stroke="#3a3326" stroke-width="1"/>' +
        ringDots(4, 27, function (i) { return '<path d="' + SUITS[i] + '" fill="' + (i === 1 || i === 2 ? '#e8695e' : '#fbf8ef') + '" transform="scale(.95)"/>'; });
    },
    board: function () {
      return '<circle cx="32" cy="40" r="27" fill="#f6ead8"/><circle cx="32" cy="40" r="27" fill="none" stroke="#c48a4c" stroke-width="6"/><circle cx="32" cy="40" r="27" fill="none" stroke="#6e4422" stroke-width="6" stroke-dasharray="4.24 4.24"/>' +
        '<circle cx="32" cy="40" r="29.6" fill="none" stroke="#3a3326" stroke-width="1"/><circle cx="32" cy="40" r="24.4" fill="none" stroke="#3a3326" stroke-width="1"/>';
    },
    globe: function () {
      return '<circle cx="32" cy="40" r="27" fill="#dcebf8"/><ellipse cx="32" cy="40" rx="12" ry="27" fill="none" stroke="#8fb6de" stroke-width="1.2"/><path d="M5 40h54M8.5 27h47M8.5 53h47" stroke="#8fb6de" stroke-width="1.2"/>' +
        '<circle cx="32" cy="40" r="27" fill="none" stroke="#2f6fc0" stroke-width="4"/><circle cx="32" cy="40" r="29.2" fill="none" stroke="#3a3326" stroke-width="1"/>' +
        ringDots(8, 27, function () { return '<circle r="1.3" fill="#fbf8ef"/>'; });
    }
  };
  function part(id) { var m = /^avatar\.[a-z]+\.([a-z]+)$/.exec(id || ''); return m ? m[1] : ''; }
  function framePart(id) { var m = /^passport\.frame\.([a-z]+)$/.exec(id || ''); return m && FRAME[m[1]] ? m[1] : ''; }
  // Pip in its look. w: { hat, coat, badge, frame } item ids ('' for none). o.cls adds a class; o.title a name for screen readers.
  function pip(w, o) {
    w = w || {}; o = o || {};
    var h = HAT[part(w.hat)], c = COAT[part(w.coat)], b = BADGE[part(w.badge)];
    var s = '<svg viewBox="0 0 64 72" class="tw-pip' + (o.cls ? ' ' + o.cls : '') + '"' + (o.title ? ' role="img" aria-label="' + esc(o.title) + '"' : ' aria-hidden="true"') + '><defs>' + CLIP + '</defs>';
    var fr = framePart(w.frame);
    if (fr) s += '<g class="tw-frame">' + FRAME[fr]() + '</g>';
    if (part(w.coat) === 'cape') s += '<path d="M14 44c-6 10-6 20 0 24h36c6-4 6-14 0-24z" fill="#2f7a3d" ' + SW + '/>';
    s += '<ellipse cx="24" cy="63" rx="6" ry="3.4" fill="#e8a65a" ' + SW + '/><ellipse cx="40" cy="63" rx="6" ry="3.4" fill="#e8a65a" ' + SW + '/>';
    s += '<circle cx="32" cy="42" r="20" fill="#fbf1d6"/>';
    if (c) s += c;
    s += '<circle cx="32" cy="42" r="20" fill="none" ' + SW + '/>';
    s += '<g class="tw-eyes"><circle cx="25" cy="37" r="2.4" fill="' + K + '"/><circle cx="39" cy="37" r="2.4" fill="' + K + '"/></g>' +
      '<circle cx="21" cy="43" r="2.6" fill="#f3a6a0" opacity=".7"/><circle cx="43" cy="43" r="2.6" fill="#f3a6a0" opacity=".7"/>' +
      '<path d="M28.5 43q3.5 3 7 0" fill="none" stroke="' + K + '" stroke-width="1.5" stroke-linecap="round"/>';
    s += o.wave ? '<g class="tw-arm"><path d="M50 45q6-3 7-9" fill="none" stroke="' + K + '" stroke-width="1.8" stroke-linecap="round"/><circle cx="57" cy="34" r="3.4" fill="#fbf1d6" ' + SW + '/></g>' : '';
    if (b) s += '<g transform="translate(24 55)">' + b + '</g>';
    if (h) s += '<g class="tw-hat">' + h + '</g>';
    return s + '</svg>';
  }

  // The sky behind the Town: soft hills, two clouds and a sun. Wide and short; css stretches it behind the streets.
  var SKY = '<svg viewBox="0 0 390 120" preserveAspectRatio="xMidYMax slice" class="tw-sky" aria-hidden="true">' +
    '<circle cx="330" cy="30" r="16" fill="#ffe08a"/><circle cx="330" cy="30" r="24" fill="#ffe08a" opacity=".3"/>' +
    '<g fill="#fff" opacity=".9"><ellipse cx="70" cy="30" rx="26" ry="9"/><ellipse cx="88" cy="24" rx="14" ry="9"/><ellipse cx="220" cy="46" rx="20" ry="7"/><ellipse cx="234" cy="41" rx="11" ry="7"/></g>' +
    '<path d="M0 104c50-30 110-34 170-10s120 18 220-12v38H0z" fill="#cfe2b2"/><path d="M0 114c70-18 140-16 210-4s120 6 180-8v18H0z" fill="#b9d69a"/></svg>';

  // A lot's colours from its place in the street: a roof colour and the stamp ink (the Passport's four inks).
  var ROOFS = ['#d8574b', '#3d7cc9', '#4ea05c', '#e0a52a', '#8f5cc0', '#e07f3c', '#2f9c98', '#c65f86', '#6f82d6'];
  var INKS = ['#2f5d9a', '#b8322a', '#2e7d4f', '#6a3d9a'];
  function colours(i, glyph) { return { roof: ROOFS[i % ROOFS.length], ink: INKS[i % INKS.length], glyph: glyph }; }

  var Art = { building: building, colours: colours, pip: pip, part: part, FRAMES: Object.keys(FRAME), SKY: SKY, KINDS: Object.keys(KINDS), HATS: Object.keys(HAT), COATS: Object.keys(COAT), BADGES: Object.keys(BADGE) };
  if (typeof module !== 'undefined' && module.exports) module.exports = Art;
  else root.OGTownArt = Art;
})(typeof window !== 'undefined' ? window : globalThis);
