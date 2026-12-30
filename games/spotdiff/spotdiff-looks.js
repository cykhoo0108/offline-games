// Spot the Difference looks (data, no DOM). A look is how a picture is drawn. Each theme has its own
// look (Ink Sketch or Halftone Line, as before); any theme can also be drawn in any other look, and a
// theme in one look is one puzzle. The new looks take style ideas (palette, line weights, fills; no code
// or images) from the illustration skills in MengTo/Skills (MIT).
// hex: the look's colour for each colour name the drawings use (K = line ink); palette: the colours an
// object may take; minDE: two colours a "new colour" may swap between differ by at least this (CIE76).
(function (root) {
  'use strict';
  // Background names (sky, grass, ...) are light tints; object colours are full and far apart.
  var LOOKS = {
    fl: { id: 'fl', name: 'Flat', short: 'Flat', salt: 1009, diffs: [5, 7], area: 650, grow: 1.42, shrink: 0.6, par: 20, minDE: 30,
      hex: { K: '#011b5c', P: '#ffffff', white: '#ffffff', cream: '#fff8ec', wall: '#f3f1fb', tile: '#e6f4f3', sky: '#e4eefb',
        grass: '#d3ecc4', sand: '#fbefcb', sea: '#bfe3ee', night: '#575caa', red: '#ff5a6e', yellow: '#fec600', green: '#3fae6a',
        blue: '#6a6ceb', teal: '#93d7d5', pink: '#ffa3c4', leaf: '#23845a', wood: '#f2a65a', woodl: '#ffe0b5', dark: '#2b2f73',
        metal: '#c9cde6', p: '#ffffff', l: '#e4e0f7', m: '#9e91e1', k: '#2b2f73' } },
    oc: { id: 'oc', name: 'Outlined Cartoon', short: 'Cartoon', salt: 2003, diffs: [5, 7], area: 650, grow: 1.42, shrink: 0.6, par: 20, minDE: 30,
      hex: { K: '#1e1b1b', P: '#ffffff', white: '#ffffff', cream: '#fff6e6', wall: '#fdf7ee', tile: '#e6e3ee', sky: '#dfe4f8',
        grass: '#c8e8c0', sand: '#fbe8c4', sea: '#b9c6f0', night: '#4c5fb6', red: '#e5281d', yellow: '#f6c343', green: '#4ea54a',
        blue: '#6b7fd4', teal: '#35b3a6', pink: '#f6a3b6', leaf: '#2f7f2c', wood: '#e09a52', woodl: '#f3d9a8', dark: '#2b2525',
        metal: '#b9b4c4', p: '#ffffff', l: '#e6e3ee', m: '#b9b4c4', k: '#2b2525' } },
    bp: { id: 'bp', name: 'Bold Pop', short: 'Bold Pop', salt: 3001, diffs: [5, 7], area: 650, grow: 1.42, shrink: 0.6, par: 20, minDE: 30,
      hex: { K: '#1f1c4d', P: '#ffffff', white: '#ffffff', cream: '#fff4d8', wall: '#fffaf0', tile: '#eef0ff', sky: '#e6f4ff',
        grass: '#e3f8c2', sand: '#fff1c9', sea: '#c6f3f6', night: '#5a4fb0', red: '#ff8a2a', yellow: '#ffe36e', green: '#9ee037',
        blue: '#5bb8f7', teal: '#8f5cff', pink: '#ff5fa8', leaf: '#2fa36b', wood: '#ffb547', woodl: '#ffe2b0', dark: '#1f1c4d',
        metal: '#c9cbf2', p: '#ffffff', l: '#fff4d8', m: '#7d7ff7', k: '#1f1c4d' } },
    li: { id: 'li', name: 'Line Interior', short: 'Line', salt: 4007, diffs: [5, 6], area: 650, grow: 1.42, shrink: 0.6, par: 22, minDE: 30,
      hex: { K: '#3a2d66', P: '#ffffff', W: '#cfc9e0', white: '#ffffff', cream: '#ffffff', wall: '#ffffff', tile: '#fbfaff', sky: '#fbfaff',
        grass: '#f7fbf5', sand: '#fffbf3', sea: '#f6f9ff', night: '#f4f2fb', red: '#ef5b5b', yellow: '#f5c35a', green: '#9ccc6a',
        blue: '#7f9fdc', teal: '#2e9b9b', pink: '#f29bb4', leaf: '#5fae7a', wood: '#f9c99a', woodl: '#fde6cc', dark: '#3a2d66',
        metal: '#eeeaf8', p: '#ffffff', l: '#fde6cc', m: '#ab9ee6', k: '#3a2d66' } },
    fb: { id: 'fb', name: 'Flat with Black', short: 'Flat Black', salt: 5003, diffs: [5, 7], area: 650, grow: 1.42, shrink: 0.6, par: 20, minDE: 30,
      hex: { K: '#15202f', P: '#ffffff', white: '#ffffff', cream: '#fbf3e4', wall: '#f7f6f2', tile: '#e9f3f6', sky: '#e7f2f7',
        grass: '#e1efcc', sand: '#fbf0d2', sea: '#c7e3ee', night: '#4b5662', red: '#ea6a52', yellow: '#f9db74', green: '#8fbb57',
        blue: '#4a8bab', teal: '#2f9e8f', pink: '#f3a6c0', leaf: '#5c8f3a', wood: '#d9ab3c', woodl: '#fadfb9', dark: '#15202f',
        metal: '#b7c0c9', p: '#ffffff', l: '#e7f2f7', m: '#97c8df', k: '#15202f' } }
  };
  var PALETTE = ['red', 'yellow', 'green', 'blue', 'teal', 'pink'];
  // Kinds that look almost the same flipped in a clean look (under 8% of the box changes; measured in the
  // browser): they are never the flipped difference in that look.
  var NO_FLIP = {
    fl: 'alarm alien barn bird canoe clock dresser easel gauge guitar hangclock kite mirror nightlamp owl postbox pot satellite scale scarecrow suitcase ticketm toaster toolbox',
    oc: 'alarm barn bird canoe clock dresser gauge guitar hangclock kite mirror nightlamp owl pot satellite scale suitcase ticketm toolbox',
    bp: 'bird',
    li: 'alarm alien barn bird canoe clock dresser easel gauge guitar hangclock kite mirror nightlamp owl pot satellite scale scarecrow suitcase ticketm toaster toolbox',
    fb: 'alarm alien barn bird canoe clock dresser easel gauge guitar hangclock kite mirror nightlamp owl postbox pot pumpkin satellite scale scarecrow snowman suitcase ticketm toaster toolbox'
  };
  Object.keys(LOOKS).forEach(function (k) {
    LOOKS[k].palette = PALETTE; LOOKS[k].noFlip = {};
    NO_FLIP[k].split(' ').forEach(function (kind) { LOOKS[k].noFlip[kind] = 1; });
  });
  var NEW_LOOKS = ['fl', 'oc', 'bp', 'li', 'fb'];

  // CIE76 colour distance between two #rrggbb colours.
  function lab(hex) {
    var v = [1, 3, 5].map(function (i) { var c = parseInt(hex.substr(i, 2), 16) / 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; });
    var x = (v[0] * 0.4124 + v[1] * 0.3576 + v[2] * 0.1805) / 0.95047, y = v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722, z = (v[0] * 0.0193 + v[1] * 0.1192 + v[2] * 0.9505) / 1.08883;
    var f = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  }
  function deltaE(a, b) { var p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }

  var Looks = { LOOKS: LOOKS, NEW_LOOKS: NEW_LOOKS, deltaE: deltaE };
  if (typeof module !== 'undefined' && module.exports) module.exports = Looks;
  else root.SpotDiffLooks = Looks;
})(this);
