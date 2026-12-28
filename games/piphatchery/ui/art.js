// Pip Hatchery art: icons, dice, beasts, keepers, map bits and edge decorations, all our own inline SVG
// (window.HatchArt). Drawings only: reads no rules. From the static mock (offline-apps-design/new-ideas/dino/static/).
(function (root) {
  'use strict';
  var H = root.HatchArt = {};

  var INK = '#2f3350';
  // Icon bodies, drawn in a 24 x 24 box.
  var B = {
    leaf: '<path d="M4.5 19.5C4 11 9 4.5 20 4c.3 10-5.5 15.8-15.5 15.5z" fill="#6dbb5a" stroke="#2f6b2a" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 19.3 15 9.5" stroke="#2f6b2a" stroke-width="1.5" stroke-linecap="round"/>',
    fang: '<path d="M6 4.5h12c.2 6.5-1.8 11.8-6 15.5-4.2-3.7-6.2-9-6-15.5z" fill="#fff" stroke="#c9463d" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 8.5q3 1.5 6 0" fill="none" stroke="#e8a09a" stroke-width="1.4" stroke-linecap="round"/>',
    star: '<path d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3-4.6-4.4 6.3-.8z" fill="#b48ae6" stroke="#553090" stroke-width="1.5" stroke-linejoin="round"/>',
    coin: '<circle cx="12" cy="12" r="8.6" fill="#ffd34d" stroke="#8a6a07" stroke-width="1.6"/><circle cx="12" cy="12" r="5.8" fill="none" stroke="#d9a520" stroke-width="1.2"/>',
    path: '<ellipse cx="6.5" cy="17" rx="4" ry="2.8" fill="#d8cdb4" stroke="#6f6656" stroke-width="1.4"/><ellipse cx="13" cy="11.5" rx="3.6" ry="2.6" fill="#d8cdb4" stroke="#6f6656" stroke-width="1.4"/><ellipse cx="18.5" cy="6" rx="3.2" ry="2.3" fill="#d8cdb4" stroke="#6f6656" stroke-width="1.4"/>',
    shield: '<path d="M12 3 19.5 5.6v5.6c0 4.8-3.2 8-7.5 9.8-4.3-1.8-7.5-5-7.5-9.8V5.6z" fill="#7fb2ec" stroke="#1f4f86" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6v12" stroke="#fff" stroke-width="1.6" opacity=".7"/>',
    danger: '<circle cx="12" cy="12" r="7.5" fill="#e2483b" stroke="#8e2a22" stroke-width="1.4"/><path d="M12 7.5v5.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="16.3" r="1.4" fill="#fff"/>',
    cheer: '<path d="M12 2.5l1.9 4.2 4.4-1.6-1.6 4.4 4.2 1.9-4.2 1.9 1.6 4.4-4.4-1.6L12 20.3l-1.9-4.2-4.4 1.6 1.6-4.4L3.1 11.4l4.2-1.9-1.6-4.4 4.4 1.6z" fill="#ffd34d" stroke="#c77d12" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 12.5q3 3 6 0" fill="none" stroke="#8a4b07" stroke-width="1.4" stroke-linecap="round"/><circle cx="9.6" cy="10" r="1" fill="#8a4b07"/><circle cx="14.4" cy="10" r="1" fill="#8a4b07"/>',
    hut: '<path d="M4 10h16v10H4z" fill="#fff3e0" stroke="' + INK + '" stroke-width="1.5"/><path d="M2.5 10 5 4h14l2.5 6z" fill="#f08a5d" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 4l-1 6M12 4v6M16 4l1 6" stroke="#fff" stroke-width="1.6"/><path d="M9.5 20v-5h5v5" fill="#ffd34d" stroke="' + INK + '" stroke-width="1.3"/>',
    whirly: '<path d="M12 12V3.5a5 5 0 0 1 5 5zM12 12h8.5a5 5 0 0 1-5 5zM12 12v8.5a5 5 0 0 1-5-5zM12 12H3.5a5 5 0 0 1 5-5z" fill="#ff9ec2" stroke="' + INK + '" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 12V3.5a5 5 0 0 1 5 5zM12 12v8.5a5 5 0 0 1-5-5z" fill="#8fd3e8"/><circle cx="12" cy="12" r="1.8" fill="#ffd34d" stroke="' + INK + '" stroke-width="1.2"/>',
    stall: '<path d="M5 9h14l-1.2 11H6.2z" fill="#b8e0a8" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/><path d="M8.5 9a3.5 3.5 0 0 1 7 0" fill="none" stroke="' + INK + '" stroke-width="1.5"/><path d="M12 12.2l1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z" fill="#ffd34d" stroke="#8a6a07" stroke-width=".8"/>',
    egg: '<path d="M12 3c4 0 7 6 7 10.5S16 21 12 21s-7-3-7-7.5S8 3 12 3z" fill="#fff6e3" stroke="' + INK + '" stroke-width="1.5"/><circle cx="9.5" cy="10" r="1.2" fill="#8cc47a"/><circle cx="14" cy="8" r=".9" fill="#e39a6a"/><circle cx="14.5" cy="14" r="1.3" fill="#8cc47a"/><circle cx="9.5" cy="16" r=".9" fill="#e39a6a"/>',
    escape: '<path d="M2 20h20" stroke="#8a6a45" stroke-width="2"/><path d="M5 20V11M10 20V11M15 20V11M20 20V11M3 13.5h19M3 17h19" stroke="#8a6a45" stroke-width="1.6"/><circle cx="12" cy="9.5" r="5.5" fill="#9ad08a" stroke="' + INK + '" stroke-width="1.4"/><circle cx="10" cy="8.6" r="1.4" fill="#fff" stroke="' + INK + '" stroke-width=".8"/><circle cx="14" cy="8.6" r="1.4" fill="#fff" stroke="' + INK + '" stroke-width=".8"/><circle cx="10.2" cy="8.9" r=".6" fill="' + INK + '"/><circle cx="14.2" cy="8.9" r=".6" fill="' + INK + '"/><path d="M5 11.5h16" stroke="#8a6a45" stroke-width="1.6"/>',
    gate: '<path d="M4 21V10a8 8 0 0 1 16 0v11" fill="#f6e2b8" stroke="' + INK + '" stroke-width="1.6"/><path d="M8 21v-9a4 4 0 0 1 8 0v9" fill="#fffdf6" stroke="' + INK + '" stroke-width="1.4"/><path d="M12 2.5v-1M3 9l-1-.5M21 9l1-.5" stroke="#e2614f" stroke-width="1.4"/>',
    // UI
    dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="#fffdf6" stroke="currentColor" stroke-width="1.8"/><circle cx="8.5" cy="8.5" r="1.6" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
    park: '<path d="M3 19h18M5 19v-6M9.5 19v-6M14.5 19v-6M19 19v-6M3.5 14.5h17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 10c0-3 2-5.5 4-5.5s4 2.5 4 5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="8" r="1.2" fill="currentColor"/>',
    lab: '<path d="M9 3h6M10 3v5.5L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9.5V3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><ellipse cx="12" cy="16.5" rx="2.6" ry="3" fill="currentColor" opacity=".35"/>',
    crew: '<circle cx="8.5" cy="8.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="9.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.5 20c.5-4 3-6 6-6s5.5 2 6 6M14.5 14.5c3 0 5.5 1.5 6.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    score: '<path d="M7 4h10v4a5 5 0 0 1-10 0z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.7 3.5M17 6h2.5a2.5 2.5 0 0 1-2.7 3.5M12 13v4M8 20h8M9 17h6v3H9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    undo: '<path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    turn: '<path d="M20 12a8 8 0 1 1-2.4-5.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    flip: '<path d="M12 3v18" stroke="currentColor" stroke-width="2" stroke-dasharray="2 2.5"/><path d="M9 7 4 12l5 5zM15 7l5 5-5 5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    tick: '<path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    swap: '<path d="M4 8h14l-3-3M20 16H6l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    trophy: '<path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="#ffd34d" stroke="' + INK + '" stroke-width="1.5"/><path d="M7 5H4a3 3 0 0 0 3.4 4.2M17 5h3a3 3 0 0 1-3.4 4.2" fill="none" stroke="' + INK + '" stroke-width="1.5"/><path d="M12 13v4M8.5 17h7v3.5h-7z" fill="#e8b33a" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/>',
    hint: '<path d="M9 17h6M10 20.5h4M12 3a6 6 0 0 0-3.6 10.8c.6.5.8 1.2.8 2V17h5.6v-1.2c0-.8.2-1.5.8-2A6 6 0 0 0 12 3z" fill="#fff3cc" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
  };
  H.B = B;
  H.icRaw = function (name, size, cls) {
    var s = size || 20, n = name, label = '';
    var m = /^coin(\d)$/.exec(name);
    if (m) { n = 'coin'; label = '<text x="12" y="16" text-anchor="middle" font-size="10" font-weight="800" fill="#6b4f00" font-family="system-ui,sans-serif">' + m[1] + '</text>'; }
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" aria-hidden="true">' + B[n] + label + '</svg>';
  };
  function nest(name, x, y, s) {
    var m = /^coin(\d)$/.exec(name), body = B[m ? 'coin' : name];
    var label = m ? '<text x="12" y="16" text-anchor="middle" font-size="11" font-weight="800" fill="#6b4f00" font-family="system-ui,sans-serif">' + m[1] + '</text>' : '';
    return '<svg x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24">' + body + label + '</svg>';
  }
  H.nest = nest;

  // The six dice. Colour + shape mark + name, never colour alone.
  H.DICE = {
    sprout: { name: 'Sprout', fill: '#6dbb5a', dark: '#2f6b2a', mark: 'leaf' },
    snap: { name: 'Snap', fill: '#e2614f', dark: '#8e2a22', mark: 'fang' },
    sun: { name: 'Sun', fill: '#f2c230', dark: '#8a6a07', mark: 'sun' },
    pebble: { name: 'Pebble', fill: '#a9a7a0', dark: '#55534d', mark: 'pebble' },
    guard: { name: 'Guard', fill: '#4e8fd6', dark: '#1f4f86', mark: 'shield' },
    wish: { name: 'Wish', fill: '#9a72d6', dark: '#553090', mark: 'star' }
  };
  var MARK = {
    leaf: '<path d="M-4 4C-4.5-1-1.5-4.5 4.5-4.6 4.6 1 1.2 4.3-4 4z" fill="#fff"/>',
    fang: '<path d="M-4.2-3.6h8.4c.1 3.8-1.3 6.6-4.2 8.4-2.9-1.8-4.3-4.6-4.2-8.4z" fill="#fff"/>',
    sun: '<circle r="3" fill="#fff"/><path d="M0-5.2v1.4M0 3.8v1.4M-5.2 0h1.4M3.8 0h1.4M-3.7-3.7l1 1M2.7 2.7l1 1M-3.7 3.7l1-1M2.7-2.7l1-1" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>',
    pebble: '<path d="M-4.5 1.5C-4.5-2-2-4 .5-4S4.8-1.8 4.6 1.2 2 4.4-.6 4.4-4.5 3.8-4.5 1.5z" fill="#fff"/>',
    shield: '<path d="M0-4.8 4.2-3.3v3.2c0 2.7-1.8 4.4-4.2 5.4-2.4-1-4.2-2.7-4.2-5.4v-3.2z" fill="#fff"/>',
    star: '<path d="M0-5 1.5-1.6 5-1.5 2.3.8 3.1 4.4 0 2.5-3.1 4.4-2.3.8-5-1.5-1.5-1.6z" fill="#fff"/>'
  };
  // face = { g: ['leaf','coin1'], or: ['shield','fang'], d: dangerDots }
  H.dieRaw = function (key, face, opts) {
    var D = H.DICE[key], o = opts || {}, items = '';
    var g = face.or || face.g || [];
    if (face.or) {
      items = nest(g[0], 9, 14, 15) + '<path d="M31 13 24.5 31" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>' + nest(g[1], 29, 16, 15);
    } else if (g.length === 1) items = nest(g[0], 16, 12, 21);
    else if (g.length === 2) items = nest(g[0], 10, 16, 16) + nest(g[1], 27, 14, 16);
    else items = nest(g[0], 8, 21, 13) + nest(g[1], 20, 15, 13) + nest(g[2], 32, 9, 13);
    var dots = '', n = face.d || 0;
    for (var i = 0; i < n; i++) dots += '<circle cx="' + (26 - (n - 1) * 3.6 + i * 7.2) + '" cy="40.5" r="2.6" fill="#e2483b" stroke="#fff" stroke-width="1"/>';
    var lbl = D.name + ': ' + (face.or ? face.or.join(' or ') : g.join(' + ')) + (n ? ', ' + n + ' danger' : ', no danger');
    return '<svg class="die' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 52 52" role="img" aria-label="' + lbl + '">' +
      '<rect x="1.5" y="1.5" width="49" height="49" rx="11" fill="' + D.fill + '" stroke="' + D.dark + '" stroke-width="2"/>' +
      '<rect x="5.5" y="6" width="41" height="40.5" rx="8" fill="#fffdf6" stroke="' + D.dark + '" stroke-width="1.2" opacity=".96"/>' +
      items + dots +
      '<g transform="translate(8.5 8.5)"><circle r="6.6" fill="' + D.fill + '" stroke="' + D.dark + '" stroke-width="1.6"/>' + MARK[D.mark] + '</g>' +
      '</svg>';
  };
  H.markChip = function (key, size) {
    var D = H.DICE[key], s = size || 18;
    return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="-8 -8 16 16" aria-hidden="true"><circle r="7.2" fill="' + D.fill + '" stroke="' + D.dark + '" stroke-width="1.6"/>' + MARK[D.mark] + '</svg>';
  };

  // Beasts: round, friendly, big eyes. Drawn in a 60 x 60 box.
  function eyes(cx, cy, gap, r) {
    return [cx - gap, cx + gap].map(function (x) {
      return '<circle cx="' + x + '" cy="' + cy + '" r="' + r + '" fill="#fff" stroke="' + INK + '" stroke-width="1.4"/><circle cx="' + (x + r * .2) + '" cy="' + (cy + r * .15) + '" r="' + r * .55 + '" fill="' + INK + '"/><circle cx="' + (x + r * .45) + '" cy="' + (cy - r * .25) + '" r="' + r * .22 + '" fill="#fff"/>';
    }).join('');
  }
  function cheeks(cx, cy, gap) { return '<ellipse cx="' + (cx - gap) + '" cy="' + cy + '" rx="3.2" ry="2" fill="#ff9ec2" opacity=".75"/><ellipse cx="' + (cx + gap) + '" cy="' + cy + '" rx="3.2" ry="2" fill="#ff9ec2" opacity=".75"/>'; }
  var S = ' stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"';
  var BEAST = {
    mossmoo: '<path d="M14 20 9 15M46 20l5-5" stroke="' + INK + '" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="9" cy="17" rx="5" ry="3" fill="#a8d48e"' + S + '/><ellipse cx="51" cy="17" rx="5" ry="3" fill="#a8d48e"' + S + '/>' +
      '<circle cx="30" cy="33" r="21" fill="#8cc47a"' + S + '/><path d="M15 20q3-6 8-3 3-6 8-2 4-5 8 0 5-2 6 4" fill="#5e9e4e"' + S + '/>' +
      '<ellipse cx="30" cy="42" rx="11" ry="7.5" fill="#fff3dc"' + S + '/><circle cx="26" cy="42" r="1.4" fill="' + INK + '"/><circle cx="34" cy="42" r="1.4" fill="' + INK + '"/>' + eyes(30, 30, 7, 4.2) + cheeks(30, 36, 14),
    puffhorn: '<path d="M30 17 27 5q3-2 6 0z" fill="#ffe9a8"' + S + '/>' +
      '<path d="M30 14c5 0 7 3 9 4 4-1 8 2 8 6 4 2 5 7 2 10 2 4 0 9-4 10-1 4-6 6-10 4-3 3-8 3-11 0-4 2-9 0-10-4-4-1-6-6-4-10-3-3-2-8 2-10 0-4 4-7 8-6 2-1 4-4 9-4z" fill="#f4c6e4"' + S + '/>' +
      eyes(30, 31, 7, 4.4) + cheeks(30, 38, 13) + '<path d="M26 41q4 3 8 0" fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>',
    zippip: '<path d="M50 38l5-3-2 5 5-1-4 5" fill="none" stroke="#c77d12" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="29" cy="34" r="19" fill="#ffd96b"' + S + '/><path d="M22 16q2-6 6-2 2-5 6 1" fill="#ffd96b"' + S + '/>' +
      '<path d="M26 39l4 4 4-4z" fill="#f08a5d"' + S + '/>' + eyes(29, 31, 7, 4.3) + cheeks(29, 38, 13) +
      '<path d="M12 36q-4 2-4 6M46 36q4 2 4 6" fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>',
    snapkin: '<ellipse cx="30" cy="35" rx="22" ry="18" fill="#7fcfc0"' + S + '/><ellipse cx="30" cy="42" rx="13" ry="7" fill="#d9f2ec" stroke="none"/>' +
      '<circle cx="15" cy="22" r="3" fill="#5aae9e"/><circle cx="45" cy="22" r="3" fill="#5aae9e"/><circle cx="22" cy="18" r="2.2" fill="#5aae9e"/>' +
      eyes(30, 29, 8, 4.6) + '<path d="M18 38q12 10 24 0z" fill="#fff"' + S + '/><path d="M24 39.5v3M30 40.5v3.5M36 39.5v3" stroke="' + INK + '" stroke-width="1.1"/>',
    rumblo: '<circle cx="14" cy="15" r="6" fill="#a68a6d"' + S + '/><circle cx="46" cy="15" r="6" fill="#a68a6d"' + S + '/><circle cx="14" cy="15" r="2.6" fill="#e8cfb0"/><circle cx="46" cy="15" r="2.6" fill="#e8cfb0"/>' +
      '<path d="M30 10c13 0 23 9 23 24 0 11-9 18-23 18S7 45 7 34c0-15 10-24 23-24z" fill="#b89a7b"' + S + '/><path d="M15 26q3-2 6 0M39 26q3-2 6 0M20 47q4 2 8 1" stroke="#8a6f55" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="30" cy="41" rx="10" ry="7" fill="#e8cfb0"' + S + '/><ellipse cx="30" cy="38.5" rx="3" ry="2" fill="' + INK + '"/>' + eyes(30, 30, 8, 3.8) + cheeks(30, 37, 16),
    boomtuft: '<circle cx="20" cy="11" r="5" fill="#f5a35a"' + S + '/><circle cx="30" cy="8" r="5.5" fill="#f5a35a"' + S + '/><circle cx="40" cy="11" r="5" fill="#f5a35a"' + S + '/>' +
      '<path d="M30 12c4 0 6 2 8 3 4-1 8 1 9 5 4 1 6 5 5 9 3 3 2 8-1 10 0 4-4 7-8 7-2 3-6 5-9 4-3 2-7 2-9 0-4 1-8-1-9-4-4 0-7-4-6-8-3-2-3-7 0-10-1-4 2-8 6-9 1-4 5-6 9-5 2-1 3-2 5-2z" fill="#f7b874"' + S + '/>' +
      eyes(30, 31, 8, 4.6) + cheeks(30, 39, 15) + '<path d="M25 42q5 4 10 0" fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>'
  };
  H.beast = function (key, size, x, y) {
    if (x !== undefined) return '<svg x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" viewBox="0 0 60 60">' + BEAST[key] + '</svg>';
    return '<svg class="beast" width="' + size + '" height="' + size + '" viewBox="0 0 60 60" aria-hidden="true">' + BEAST[key] + '</svg>';
  };

  // Small edge decorations: fern, pebbles, speckled egg.
  H.deco = {
    fern: '<svg class="deco fern" viewBox="0 0 60 90" aria-hidden="true"><path d="M30 88C28 60 26 34 34 4" fill="none" stroke="#5e9e4e" stroke-width="2.4" stroke-linecap="round"/>' +
      [10, 20, 30, 40, 50, 60, 70].map(function (y, i) { var w = 22 - i * 2; return '<path d="M' + (31 - i * .4) + ' ' + (88 - y) + 'q-' + w + ' -4 -' + (w + 4) + ' -14q' + (w - 4) + ' 2 ' + (w + 4) + ' 12z" fill="#8cc47a" opacity=".9"/><path d="M' + (31 - i * .4) + ' ' + (88 - y) + 'q' + w + ' -6 ' + (w + 2) + ' -16q-' + (w - 2) + ' 3 -' + (w + 2) + ' 14z" fill="#a8d48e" opacity=".9"/>'; }).join('') + '</svg>',
    pebbles: '<svg class="deco pebbles" viewBox="0 0 70 26" aria-hidden="true"><ellipse cx="14" cy="17" rx="12" ry="7" fill="#d8d3c6" stroke="#8f8a7d" stroke-width="1.4"/><ellipse cx="38" cy="19" rx="8" ry="5" fill="#e6e0d2" stroke="#8f8a7d" stroke-width="1.4"/><ellipse cx="56" cy="15" rx="10" ry="6.5" fill="#cfc8b8" stroke="#8f8a7d" stroke-width="1.4"/></svg>',
    egg: '<svg class="deco degg" viewBox="0 0 30 38" aria-hidden="true"><path d="M15 2c7 0 13 11 13 20s-6 14-13 14S2 31 2 22 8 2 15 2z" fill="#fff6e3" stroke="#b9a37a" stroke-width="1.6"/><circle cx="10" cy="15" r="2" fill="#8cc47a"/><circle cx="19" cy="11" r="1.5" fill="#e39a6a"/><circle cx="20" cy="22" r="2.2" fill="#8cc47a"/><circle cx="11" cy="27" r="1.5" fill="#e39a6a"/><circle cx="15" cy="20" r="1.1" fill="#b48ae6"/></svg>'
  };

  // ---- our names on top of the mock's drawings ----
  B.any = '<circle cx="12" cy="12" r="8.6" fill="#fff3cc" stroke="#8a6a07" stroke-width="1.6"/><path d="M9.3 9.5a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2.9-1.2 1.8v.6" fill="none" stroke="#6b4f00" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17.3" r="1.2" fill="#6b4f00"/>';
  B.build = '<path d="M3 20V9l4-3 4 3v11M13 20v-8l4-3 4 3v8M2 20h20" fill="#cfe7f7" stroke="' + INK + '" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 2v4M17 5v4" stroke="#e2614f" stroke-width="1.5"/><path d="M6 14h2M16 15h2" stroke="' + INK + '" stroke-width="1.4"/>';
  B.pip = '<circle cx="12" cy="13" r="8.5" fill="#ffd96b" stroke="' + INK + '" stroke-width="1.5"/><circle cx="9" cy="12" r="1.3" fill="' + INK + '"/><circle cx="15" cy="12" r="1.3" fill="' + INK + '"/><path d="M9 16q3 2.4 6 0" fill="none" stroke="' + INK + '" stroke-width="1.4" stroke-linecap="round"/><path d="M12 4.5q1-3 3-2" fill="none" stroke="#5e9e4e" stroke-width="1.6" stroke-linecap="round"/>';
  B.rock = '<path d="M3 19c0-6 4-11 9-11s9 5 9 11z" fill="#c9c4b6" stroke="#6f6656" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 13l2 2" stroke="#6f6656" stroke-width="1.3" stroke-linecap="round"/>';
  var PH = '<rect x="7" y="2.5" width="10" height="19" rx="2.2" fill="#fffdf6" stroke="currentColor" stroke-width="1.6"/>';
  B['m-solo'] = PH + '<circle cx="12" cy="11" r="2.4" fill="#ffd96b" stroke="currentColor" stroke-width="1.2"/><path d="M9 16h6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>';
  B['m-pass'] = PH + '<path d="M2 12h3M19 12h3M4 10l-2 2 2 2M20 10l2 2-2 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>';
  B['m-host'] = PH + '<rect x="9.5" y="7" width="5" height="5" rx="1.2" fill="#f2c230" stroke="currentColor" stroke-width="1.1"/><path d="M9.5 15h5" stroke="currentColor" stroke-width="1.4"/>';
  B['m-hostplay'] = PH + '<rect x="9.5" y="6" width="5" height="4" rx="1" fill="#f2c230" stroke="currentColor" stroke-width="1.1"/><path d="M9.5 13h5M9.5 16h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>';
  B['m-player'] = PH + '<path d="M9.5 8h5M9.5 11h5M9.5 14h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="12" cy="18.5" r="1" fill="currentColor"/>';
  var ICON = { L: 'leaf', F: 'fang', X: 'star', C: 'coin', P: 'path', S: 'shield', D: 'danger', h: 'hut', w: 'whirly', t: 'stall', A: 'any',
    hatch: 'egg', forage: 'leaf', stash: 'coin', craft: 'path', echo: 'swap' };
  H.ic = function (name, size, cls) { return H.icRaw(ICON[name] || name, size, cls); };
  // A die from its id and face code ('L1C1', 'S1/L1*1', 'C3*2').
  function items(g) {
    var out = [];
    Object.keys(g).forEach(function (k) {
      var n = g[k];
      if (k === 'C') { out.push('coin' + n); return; }
      for (var i = 0; i < n; i++) out.push(ICON[k] || k);
    });
    return out.slice(0, 3);
  }
  H.die = function (id, code, opts) {
    var parts = code.split('*'), d = parts[1] ? +parts[1] : 0, face;
    var gs = function (s) { var g = {}, re = /([A-Za-z])(\d+)/g, m; while ((m = re.exec(s))) g[m[1]] = (g[m[1]] || 0) + (+m[2]); return g; };
    if (parts[0].indexOf('/') >= 0) face = { or: parts[0].split('/').map(function (s) { return items(gs(s))[0]; }), d: d };
    else face = { g: items(gs(parts[0])), d: d };
    return H.dieRaw(id, face, opts).replace('role="img"', 'aria-hidden="true"');
  };
  H.rock = function () { return H.icRaw('rock', 22); };
  // A pen: its beast, once per beast in it (up to 4, small).
  H.penArt = function (kind, n) {
    if (!n) return '<span class="pa empty">' + H.beast(kind, 22) + '</span>';
    var s = n > 1 ? 22 : 30, h = '';
    for (var i = 0; i < Math.min(n, 4); i++) h += H.beast(kind, s);
    return '<span class="pa n' + Math.min(n, 4) + '">' + h + '</span>';
  };
  var KCOL = { fen: '#4e8fd6', pia: '#a9a7a0', ezra: '#6dbb5a', tilly: '#ff9ec2', ollie: '#7fcfc0', bo: '#8cc47a', mai: '#f08a5d', kit: '#4e8fd6',
    ivy: '#b48ae6', pom: '#f2c230', bram: '#e8b33a', hana: '#9a72d6', lu: '#ffd34d', rue: '#a68a6d', sam: '#e2614f' };
  // A keeper: a round friendly face in a coloured cap, with a first letter.
  H.keeper = function (id, size) {
    var c = KCOL[id] || '#ccc', ch = id[0].toUpperCase();
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="17" r="10" fill="#ffe3c4" stroke="' + INK + '" stroke-width="1.4"/>' +
      '<path d="M5 14a10 8 0 0 1 20 0z" fill="' + c + '" stroke="' + INK + '" stroke-width="1.4"/><circle cx="11.5" cy="18" r="1.2" fill="' + INK + '"/><circle cx="18.5" cy="18" r="1.2" fill="' + INK + '"/>' +
      '<path d="M12 22q3 2 6 0" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-linecap="round"/><text x="15" y="12.5" text-anchor="middle" font-size="6.5" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">' + ch + '</text></svg>';
  };
  H.shapeMini = function (shape, cell) {
    var w = 0, h = 0, r = '';
    shape.forEach(function (p) { w = Math.max(w, p[0] + 1); h = Math.max(h, p[1] + 1); r += '<rect x="' + (p[0] * 6 + .5) + '" y="' + (p[1] * 6 + .5) + '" width="5" height="5" rx="1" fill="#cfe7f7" stroke="' + INK + '" stroke-width=".8"/>'; });
    return '<svg width="' + cell + '" height="' + cell + '" viewBox="-1 -1 ' + (Math.max(w, h) * 6 + 2) + ' ' + (Math.max(w, h) * 6 + 2) + '" aria-hidden="true">' + r + '</svg>';
  };
  var D = root.HatchData;
  H.mapMini = function (id) {
    var M = D.MAPS[id], r = '<rect x="0" y="0" width="50" height="50" rx="4" fill="#fffaf0" stroke="' + INK + '" stroke-width="1.5"/>';
    M.stream.forEach(function (p) { r += '<rect x="' + (p[0] * 5) + '" y="' + (p[1] * 5) + '" width="5" height="5" fill="#9fd3ec"/>'; });
    M.bridges.forEach(function (p) { r += '<rect x="' + (p[0] * 5) + '" y="' + (p[1] * 5) + '" width="5" height="5" fill="#c9a77a"/>'; });
    M.rocks.forEach(function (p) { r += '<circle cx="' + (p[0] * 5 + 2.5) + '" cy="' + (p[1] * 5 + 2.5) + '" r="2.2" fill="#a9a39a"/>'; });
    D.GATE.forEach(function (p) { r += '<rect x="' + (p[0] * 5) + '" y="' + (p[1] * 5) + '" width="5" height="5" fill="#f6e2b8" stroke="' + INK + '" stroke-width=".6"/>'; });
    return '<svg width="54" height="54" viewBox="-2 -2 54 54" aria-hidden="true">' + r + '</svg>';
  };
  H.cover = function () {
    return '<svg viewBox="0 0 320 120" width="100%" aria-hidden="true"><path d="M0 92q80-26 160-6t160-8v42H0z" fill="#cfe7b6"/><path d="M0 104q90-18 170-2t150-6v24H0z" fill="#b8dc9e"/>' +
      H.beast('mossmoo', 54, 22, 52) + H.beast('zippip', 44, 92, 62) + H.beast('rumblo', 66, 140, 40) + H.beast('puffhorn', 46, 214, 60) + H.beast('boomtuft', 50, 262, 50) +
      '<g transform="translate(118 22)">' + B.egg.replace(/<path/, '<path transform="scale(1.6)"') + '</g></svg>';
  };
  H.decos = function () { return '<span class="dc d1">' + H.deco.fern + '</span><span class="dc d2">' + H.deco.egg + '</span><span class="dc d3">' + H.deco.pebbles + '</span>'; };
})(typeof window !== 'undefined' ? window : globalThis);
