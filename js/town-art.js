// Your Pip and its looks (v1.228.0, Linked games Phase 4; v1.287.0 the Outlined Cartoon look, offline-apps-design/
// new-ideas/art-restyle/pip-town/DESIGN.md; style ideas from MengTo/Skills illustration-outlined-cartoon, MIT, no code or
// images). Inline SVG strings only, no rules. Pip is 64 x 72: the same round cream body, orange feet and rosy cheeks,
// now in a warm near-black ink line of three weights (body 2.2, hats and feet 1.7, eyes 1.2), with big white eyes, thick
// tapered brows, an open smile and white shine slivers. Every hat, coat, badge and frame keeps its place. Drawn on the
// Town page, Home, the Passport, the Collection and game seats (js/pip-seat.js). The Town's buildings and sky (Bold Pop):
// js/town-pop-art.js, which adds building, colours, SKY and KINDS to this object.
//   OGTownArt.pip({ hat, coat, badge, frame }, { wave, cls, title })
(function (root) {
  'use strict';
  var K = '#1e1b1b', I = K, SW = 'stroke="' + K + '" stroke-width="1.7" stroke-linejoin="round"', SWO = 'stroke="' + K + '" stroke-width="2.2" stroke-linejoin="round"';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function f(n) { return Math.round(n * 100) / 100; }
  // A hand-inked sliver: a curve a-c-b that swells to w in the middle and ends in two points.
  function lens(a, c, b, w, fill) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * w, ny = dx / l * w;
    return '<path d="M' + f(a[0]) + ' ' + f(a[1]) + 'Q' + f(c[0] + nx) + ' ' + f(c[1] + ny) + ' ' + f(b[0]) + ' ' + f(b[1]) + 'Q' + f(c[0] - nx) + ' ' + f(c[1] - ny) + ' ' + f(a[0]) + ' ' + f(a[1]) + 'z" fill="' + (fill || K) + '"/>';
  }
  function shine(a, c, b) { return lens(a, c, b, 1.6, '#fff'); }

  // ---- Pip's looks. Coat under the hat, badge on the coat. Same shapes and colours as before, in the ink line.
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
    lantern: '<path d="M0-6v1.4" stroke="#1e1b1b" stroke-width=".8"/><ellipse cx="0" cy="0" rx="3.8" ry="4.2" fill="#d8433b" stroke="#6e1a12" stroke-width="1"/><path d="M-2.4-4.6h4.8M-2.4 4.6h4.8" stroke="#e6ad1f" stroke-width="1.4"/><path d="M0-4v8" stroke="#8e2018" stroke-width=".6"/>'
  };
  // v1.232.0 Linked games Phase 6: frames, a ring behind Pip (centre 32 40, radius 27). Looks only. Light colours.
  function ringDots(n, r, body) { var s = '', i, a; for (i = 0; i < n; i++) { a = (i / n) * Math.PI * 2 - Math.PI / 2; s += '<g transform="translate(' + (32 + r * Math.cos(a)).toFixed(1) + ' ' + (40 + r * Math.sin(a)).toFixed(1) + ')">' + body(i) + '</g>'; } return s; }
  var SUITS = ['M0-3.6C-1.4-1.6-3.4-.4-3.4 1.2a1.6 1.6 0 0 0 2.8 1L-1.2 3.6h2.4L.6 2.2a1.6 1.6 0 0 0 2.8-1C3.4-.4 1.4-1.6 0-3.6z', 'M0 3.4C-1-2.2-3.6-1.6-3.6-.8a1.8 1.8 0 0 1 3.6-1.2 1.8 1.8 0 0 1 3.6 1.2C3.6 1.6 1 2.2 0 3.4z', 'M0-3.6L2.8 0 0 3.6-2.8 0z', 'M0-3.4a1.4 1.4 0 1 1 0 .1zM-1.9-.2a1.4 1.4 0 1 1 0 .1zM1.9-.2a1.4 1.4 0 1 1 0 .1zM-.5 0h1l.6 3.6h-2.2z'];
  var FRAME = {
    klsentral: function () {
      return '<circle cx="32" cy="40" r="27" fill="#eef1f4"/><circle cx="32" cy="40" r="27" fill="none" stroke="#6a6f78" stroke-width="5.5"/>' +
        '<circle cx="32" cy="40" r="27" fill="none" stroke="#b9a07a" stroke-width="5.5" stroke-dasharray="1.6 3.2"/><circle cx="32" cy="40" r="29.4" fill="none" stroke="#1e1b1b" stroke-width="1"/><circle cx="32" cy="40" r="24.6" fill="none" stroke="#1e1b1b" stroke-width="1"/>' +
        '<g transform="translate(55 22) rotate(48)"><rect x="-6" y="-3.6" width="12" height="7.2" rx="2" fill="#d8574b" stroke="#1e1b1b" stroke-width="1"/><rect x="-3.6" y="-2" width="3" height="2.4" fill="#fff"/><rect x="1" y="-2" width="3" height="2.4" fill="#fff"/></g>';
    },
    cards: function () {
      return '<circle cx="32" cy="40" r="27" fill="#e3efe4"/><circle cx="32" cy="40" r="27" fill="none" stroke="#2f7a4f" stroke-width="6"/><circle cx="32" cy="40" r="29.6" fill="none" stroke="#1e1b1b" stroke-width="1"/><circle cx="32" cy="40" r="24.4" fill="none" stroke="#1e1b1b" stroke-width="1"/>' +
        ringDots(4, 27, function (i) { return '<path d="' + SUITS[i] + '" fill="' + (i === 1 || i === 2 ? '#e8695e' : '#fbf8ef') + '" transform="scale(.95)"/>'; });
    },
    board: function () {
      return '<circle cx="32" cy="40" r="27" fill="#f6ead8"/><circle cx="32" cy="40" r="27" fill="none" stroke="#c48a4c" stroke-width="6"/><circle cx="32" cy="40" r="27" fill="none" stroke="#6e4422" stroke-width="6" stroke-dasharray="4.24 4.24"/>' +
        '<circle cx="32" cy="40" r="29.6" fill="none" stroke="#1e1b1b" stroke-width="1"/><circle cx="32" cy="40" r="24.4" fill="none" stroke="#1e1b1b" stroke-width="1"/>';
    },
    globe: function () {
      return '<circle cx="32" cy="40" r="27" fill="#dcebf8"/><ellipse cx="32" cy="40" rx="12" ry="27" fill="none" stroke="#8fb6de" stroke-width="1.2"/><path d="M5 40h54M8.5 27h47M8.5 53h47" stroke="#8fb6de" stroke-width="1.2"/>' +
        '<circle cx="32" cy="40" r="27" fill="none" stroke="#2f6fc0" stroke-width="4"/><circle cx="32" cy="40" r="29.2" fill="none" stroke="#1e1b1b" stroke-width="1"/>' +
        ringDots(8, 27, function () { return '<circle r="1.3" fill="#fbf8ef"/>'; });
    }
  };
  // A white shine on each hat, top left (the light comes from there).
  var HAT_SHINE = {
    beanie: [[19, 26], [19.6, 20.6], [24, 18.2]], party: [[27.6, 22.4], [28.2, 16.4], [30.2, 10.6]], knight: [[18.4, 23], [19.6, 16], [25, 11.6]],
    chef: [[21.4, 19], [20.6, 13.6], [23.6, 10]], banner: [[19.4, 27], [20.8, 22], [25, 19.6]], wizard: [[25.6, 25], [27.8, 17.6], [30.8, 10.4]],
    kite: [[19, 26.6], [20.4, 21.4], [24.6, 18.6]], umbrella: [[13.4, 22.4], [16.6, 14.6], [23.6, 10.2]], lion: [[13.6, 28.4], [13.8, 24], [16.2, 20.2]]
  };
  Object.keys(HAT_SHINE).forEach(function (k) { var p = HAT_SHINE[k]; HAT[k] += shine(p[0], p[1], p[2]); });

  // The face: big white eyes with pupils and a heavy upper lid (in .tw-eyes, which blinks), thick brows, pink cheeks,
  // an open smile with teeth and a tongue.
  var EYES = '<g class="tw-eyes">' +
    '<ellipse cx="25" cy="37.6" rx="3.9" ry="4.6" fill="#fff" stroke="' + I + '" stroke-width="1.2"/><ellipse cx="39" cy="37.6" rx="3.9" ry="4.6" fill="#fff" stroke="' + I + '" stroke-width="1.2"/>' +
    '<circle cx="25.9" cy="38.5" r="2.3" fill="' + I + '"/><circle cx="39.9" cy="38.5" r="2.3" fill="' + I + '"/><circle cx="26.8" cy="37.4" r=".8" fill="#fff"/><circle cx="40.8" cy="37.4" r=".8" fill="#fff"/>' +
    lens([21.3, 35.9], [25, 30.6], [28.7, 35.9], 1.5) + lens([35.3, 35.9], [39, 30.6], [42.7, 35.9], 1.5) + '</g>';
  var BROWS = lens([21.4, 30.6], [25, 28.4], [28.6, 30.2], 2) + lens([35.4, 30.2], [39, 28.4], [42.6, 30.6], 2);
  var FACE = '<ellipse cx="18.6" cy="44.6" rx="3" ry="1.8" fill="#f6a3b6"/><ellipse cx="45.4" cy="44.6" rx="3" ry="1.8" fill="#f6a3b6"/>' +
    '<path d="M28 43.2Q32 44.3 36 43.2Q35.5 48 32 48Q28.5 48 28 43.2z" fill="#8a1b1b" stroke="' + I + '" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="M28.7 43.7Q32 44.6 35.3 43.7L35.1 44.7Q32 45.5 28.9 44.7z" fill="#fff"/><path d="M29.8 46.6Q32 45 34.2 46.6Q33.3 47.6 32 47.6Q30.7 47.6 29.8 46.6z" fill="#ec7d78"/>';
  // A foot: the orange oval, a shade sliver under the heel, a white shine on the toe.
  function foot(x) { return '<ellipse cx="' + x + '" cy="63" rx="6" ry="3.4" fill="#e8a65a" ' + SW + '/>' + lens([x - 4.6, 63.6], [x - 1, 66.2], [x + 3.6, 65.4], 1, '#c98538') + lens([x + 1.4, 61.2], [x + 3.4, 60.6], [x + 4.6, 61.8], .9, '#fff'); }
  // The waving arm, behind the body: one inked tube and hand (no seam), with two finger splits and a thumb.
  var ARM = '<g class="tw-arm"><path d="M47 47q6-2.5 9.6-10" fill="none" stroke="' + K + '" stroke-width="6.8" stroke-linecap="round"/><circle cx="57" cy="34" r="5.1" fill="' + K + '"/>' +
    '<path d="M47 47q6-2.5 9.6-10" fill="none" stroke="#fbf1d6" stroke-width="3.4" stroke-linecap="round"/><circle cx="57" cy="34" r="3.4" fill="#fbf1d6"/>' +
    '<path d="M53.4 35.4q-1.6-.4-1.4-2.4" fill="none" stroke="' + K + '" stroke-width="1.5" stroke-linecap="round"/>' + lens([55.6, 30.8], [56.2, 31.8], [56.4, 32.9], .6) + lens([58.2, 30.9], [58.4, 31.9], [58.3, 33], .6) + '</g>';

  function part(id) { var m = /^avatar\.[a-z]+\.([a-z]+)$/.exec(id || ''); return m ? m[1] : ''; }
  function framePart(id) { var m = /^passport\.frame\.([a-z]+)$/.exec(id || ''); return m && FRAME[m[1]] ? m[1] : ''; }
  // Pip in its look. w: { hat, coat, badge, frame } item ids ('' for none). o.cls adds a class; o.title a name for screen readers.
  function pip(w, o) {
    w = w || {}; o = o || {};
    var h = HAT[part(w.hat)], c = COAT[part(w.coat)], b = BADGE[part(w.badge)];
    var s = '<svg viewBox="0 0 64 72" class="tw-pip' + (o.cls ? ' ' + o.cls : '') + '"' + (o.title ? ' role="img" aria-label="' + esc(o.title) + '"' : ' aria-hidden="true"') + '><defs>' + CLIP + '</defs>';
    var fr = framePart(w.frame);
    if (fr) s += '<g class="tw-frame">' + FRAME[fr]() + '</g>';
    if (part(w.coat) === 'cape') s += '<path d="M14 44c-6 10-6 20 0 24h36c6-4 6-14 0-24z" fill="#2f7a3d" ' + SWO + '/>' + lens([13.6, 52], [12.4, 59], [15, 66], 1.1, '#1f5a2b');
    if (o.wave) s += ARM;
    s += foot(24) + foot(40);
    s += '<circle cx="32" cy="42" r="20" fill="#fbf1d6"/>' + lens([41, 59], [49, 55], [51.4, 46], 1.4, '#ead7a6') + shine([13.8, 41], [13.6, 36.5], [15.6, 32.6]);
    if (c) s += c;
    s += '<circle cx="32" cy="42" r="20" fill="none" ' + SWO + '/>';
    s += BROWS + EYES + FACE;
    if (b) s += '<g transform="translate(24 55)">' + b + '</g>';
    if (h) s += '<g class="tw-hat">' + h + '</g>';
    return s + '</svg>';
  }

  var Art = { pip: pip, part: part, lens: lens, FRAMES: Object.keys(FRAME), HATS: Object.keys(HAT), COATS: Object.keys(COAT), BADGES: Object.keys(BADGE) };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Art; require('./town-pop-art.js'); }   // node: buildings too
  else root.OGTownArt = Art;
})(typeof window !== 'undefined' ? window : globalThis);
