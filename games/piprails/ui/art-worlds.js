// Pip Rails art, part 2: the 5 worlds' shapes, landmarks and hub glyphs (our own simple drawings). Drawing only.
// v1.237.0: Kite Coast (shell, gull, sun, anchor; its 8 landmarks; the wind lane kite, A.windKite).
// art.js asks here when the map in play is not Malaysia.
(function (root) {
  'use strict';
  var A = root.RailsArt, INK = A.INK;
  function f(n) { return Math.round(n * 1000) / 1000; }
  var FILL = {
    wilds: { d: '#7cb342', k: '#f08a3c', w: '#4fb0d8', b: '#f5cd3b' },
    shores: { d: '#e7c07a', k: '#8d93a6', w: '#5fae55', b: '#a9b8ee' },
    realms: { d: '#c0504d', k: '#e9b949', w: '#a39886', b: '#7a9cc6' },
    vale: { d: '#f3c742', k: '#9b6fd0', w: '#efe9dc', b: '#c9984a' },
    kite: { d: '#f29a86', k: '#e4ecf4', w: '#f7c948', b: '#5b84c4' }
  };
  A.worldFill = function (m, t) { return (FILL[m] || {})[t]; };
  // One shape of world m, centred on x,y, about s across.
  A.worldShape = function (m, t, x, y, s, sw) {
    var h = s / 2, o = ' fill="' + FILL[m][t] + '" stroke="' + INK + '" stroke-width="' + f(sw || s * 0.12) + '" stroke-linejoin="round" stroke-linecap="round"';
    function P(pts) { return '<path d="' + pts.map(function (p, i) { return (i ? 'L' : 'M') + f(x + p[0] * h) + ' ' + f(y + p[1] * h); }).join('') + 'Z"' + o + '/>'; }
    function D(d) { return '<path d="' + d.replace(/(-?[\d.]+),(-?[\d.]+)/g, function (a, px, py) { return f(x + px * h) + ' ' + f(y + py * h); }) + '"' + o + '/>'; }
    switch (m + t) {
      case 'wildsd': case 'shoresw':   // leaf
        return D('M-.85,.7Q-1,-1 .85,-.8Q.8,.9 -.85,.7Z') + '<path d="M' + f(x - h * .65) + ' ' + f(y + h * .5) + 'L' + f(x + h * .5) + ' ' + f(y - h * .45) + '" stroke="' + INK + '" stroke-width="' + f(s * .07) + '" fill="none"/>';
      case 'wildsk':   // flame
        return D('M0,1C-1.1,1 -1,-.1 -.45,-.55L-.3,-.1L0,-1L.3,-.15L.5,-.55C1,-.1 1.1,1 0,1Z');
      case 'wildsw':   // drop
        return D('M0,-1C.45,-.3 .82,0 .82,.3C.82,.8 .4,1 0,1C-.4,1 -.82,.8 -.82,.3C-.82,0 -.45,-.3 0,-1Z');
      case 'wildsb':   // spark
        return P([[.25, -1], [-.65, .12], [-.05, .12], [-.3, 1], [.68, -.2], [.06, -.2]]);
      case 'shoresd':   // horn
        return D('M-1,-.6Q-.2,1.1 1,.1L.8,-.45Q-.1,.3 -.55,-.85Z');
      case 'shoresk':   // anvil
        return P([[-1, -.55], [.95, -.55], [.6, -.1], [.25, -.1], [.25, .35], [.62, .75], [-.62, .75], [-.25, .35], [-.25, -.1], [-.7, -.1]]);
      case 'shoresb':   // moon
        return D('M.3,-.95A1,1 0 1 0 .3,.95A.75,.75 0 1 1 .3,-.95Z'.replace(/A1,1/, 'A' + f(h) + ' ' + f(h)).replace(/A\.75,\.75/, 'A' + f(h * .75) + ' ' + f(h * .75)));
      case 'realmsd':   // shield
        return D('M-.82,-.85L.82,-.85L.82,0Q.72,.72 0,1Q-.72,.72 -.82,0Z');
      case 'realmsk':   // crown
        return P([[-.92, .62], [-.92, -.5], [-.46, .02], [0, -.82], [.46, .02], [.92, -.5], [.92, .62]]);
      case 'realmsw':   // tower
        return P([[-.6, .92], [-.6, -.48], [-.82, -.48], [-.82, -.92], [-.42, -.92], [-.42, -.66], [-.12, -.66], [-.12, -.92], [.12, -.92], [.12, -.66], [.42, -.66], [.42, -.92], [.82, -.92], [.82, -.48], [.6, -.48], [.6, .92]]);
      case 'realmsb':   // horseshoe
        return D('M-.78,.92L-.78,0A.78,.78 0 0 1 .78,0L.78,.92L.36,.92L.36,0A.36,.36 0 0 0 -.36,0L-.36,.92Z'.replace('A.78,.78', 'A' + f(h * .78) + ' ' + f(h * .78)).replace('A.36,.36', 'A' + f(h * .36) + ' ' + f(h * .36)));
      case 'valed': {   // star
        var p = [];
        for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .42 : 1; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
        return P(p);
      }
      case 'valek':   // potion: a round flask with a neck
        return D('M-.22,-1L.22,-1L.22,-.38A.7,.7 0 1 1 -.22,-.38Z'.replace('A.7,.7', 'A' + f(h * .7) + ' ' + f(h * .7)));
      case 'valew':   // feather
        return D('M-.8,1Q-.62,-.62 .82,-1Q.5,.42 -.8,1Z') + '<path d="M' + f(x - h * .55) + ' ' + f(y + h * .7) + 'L' + f(x + h * .45) + ' ' + f(y - h * .6) + '" stroke="' + INK + '" stroke-width="' + f(s * .06) + '" fill="none"/>';
      case 'kited':   // shell: a scallop fan with ribs
        return D('M0,.92L-.95,-.08Q-.85,-.92 0,-.95Q.85,-.92 .95,-.08Z') + '<path d="M' + f(x) + ' ' + f(y + h * .85) + 'L' + f(x) + ' ' + f(y - h * .8) + 'M' + f(x) + ' ' + f(y + h * .85) + 'L' + f(x - h * .55) + ' ' + f(y - h * .62) +
          'M' + f(x) + ' ' + f(y + h * .85) + 'L' + f(x + h * .55) + ' ' + f(y - h * .62) + '" stroke="' + INK + '" stroke-width="' + f(s * .06) + '" fill="none"/>';
      case 'kitek':   // gull: two curved wings
        return D('M-1,-.15Q-.5,-.8 0,-.05Q.5,-.8 1,-.15Q.55,-.25 0,.5Q-.55,-.25 -1,-.15Z');
      case 'kitew': {   // sun: a 16-point burst
        var q = [];
        for (var j = 0; j < 16; j++) { var b2 = j * Math.PI / 8, rr = j % 2 ? .68 : 1; q.push([Math.cos(b2) * rr, Math.sin(b2) * rr]); }
        return P(q);
      }
      case 'kiteb':   // anchor: a ring, a shank and a curved fluke
        return '<circle cx="' + f(x) + '" cy="' + f(y - h * .72) + '" r="' + f(h * .22) + '"' + o + '/>' +
          D('M-.14,-.5L.14,-.5L.14,.62Q.55,.55 .72,.12L.98,.3Q.75,.98 0,1Q-.75,.98 -.98,.3L-.72,.12Q-.55,.55 -.14,.62Z') +
          '<path d="M' + f(x - h * .45) + ' ' + f(y - h * .2) + 'L' + f(x + h * .45) + ' ' + f(y - h * .2) + '" stroke="' + INK + '" stroke-width="' + f(s * .1) + '" stroke-linecap="round"/>';
      default:   // vale b: key
        return '<circle cx="' + f(x - h * .45) + '" cy="' + f(y - h * .42) + '" r="' + f(h * .45) + '"' + o + '/>' + P([[-.15, -.12], [.95, 1], [.7, 1], [.55, .85], [.4, 1], [.2, .8], [-.35, .25]]);
    }
  };
  // Landmarks in a 2 x 2 box centred on 0,0 (art.js scales them). Arenas a1-a8 are drawn with their number.
  A.WORLD_LM = {
    drum: '<path d="M-.6 -.3h1.2v.8h-1.2Z" fill="#c98a6a"/><path d="M-.6 -.3q.6 -.35 1.2 0" fill="#e9dcc0"/><path d="M-.75 -.75L-.25 -.4M.75 -.75L.25 -.4" stroke-width=".1"/>',
    pit: '<path d="M-.8 -.35h1.5l-.4 .3h-.2v.35h.35v.3h-1.1v-.3h.35v-.35h-.2Z" fill="#8d93a6"/><path d="M-.1 -.8q.2 .2 0 .35" stroke="#ee8519" stroke-width=".1" fill="none"/>',
    tuskgate: '<path d="M-.6 .75V-.05a.6 .6 0 0 1 1.2 0V.75" fill="#c9a77e"/><path d="M-.85 -.3q.1 .7 .4 .75M.85 -.3q-.1 .7 -.4 .75" fill="none" stroke-width=".12"/>',
    firerock: '<path d="M-.85 .7L0 -.65L.85 .7Z" fill="#a0796a"/><path d="M0 -.1q.32 .3 0 .6q-.32 -.3 0 -.6Z" fill="#ee8519"/>',
    leafarch: '<path d="M-.7 .75V.1a.7 .7 0 0 1 1.4 0V.75h-.3V.1a.4 .4 0 0 0 -.8 0V.75Z" fill="#7cb76c"/>',
    silvertree: '<path d="M0 .8V.2" stroke-width=".14"/><path d="M-.7 .3L0 -.85L.7 .3Z" fill="#c9d3e6"/>',
    starpool: '<ellipse cx="0" cy=".35" rx=".8" ry=".35" fill="#8fc8e8"/><path d="M0 -.85l.13 .32h.34l-.27 .2l.1 .33l-.3 -.2l-.3 .2l.1 -.33l-.27 -.2h.34Z" fill="#ffd34d"/>',
    owlspire: '<path d="M-.25 .8V-.3L0 -.85L.25 -.3V.8Z" fill="#c9ced6"/><circle cx="0" cy="-.05" r=".12" fill="#ffd34d"/>',
    spire: '<path d="M-.35 .8L0 -.85L.35 .8Z" fill="#d9eef7"/><path d="M-.6 .8h1.2" stroke-width=".1"/>',
    gate: '<path d="M-.8 .8V-.55h1.6V.8Z" fill="#cfd6dc"/><path d="M-.35 .8V.05a.35 .35 0 0 1 .7 0V.8" fill="' + INK + '"/><path d="M-.8 -.55v-.2h.3v.2M-.15 -.55v-.2h.3v.2M.5 -.55v-.2h.3v.2" fill="#cfd6dc"/>',
    gate2: '<path d="M-.8 .8V-.55h1.6V.8Z" fill="#e3c9a8"/><path d="M-.35 .8V.05a.35 .35 0 0 1 .7 0V.8" fill="' + INK + '"/><path d="M0 -.95q.25 .25 0 .4q-.25 -.15 0 -.4Z" fill="#ee8519"/>',
    seatower: '<path d="M-.32 .8V-.4h.64V.8Z" fill="#e9dcc0"/><path d="M-.45 -.4h.9v-.3h-.9Z" fill="#c0504d"/><path d="M-.8 .75q.2 -.15 .4 0t.4 0t.4 0t.4 0" stroke="#4fa3d1" stroke-width=".08" fill="none"/>',
    hall: '<path d="M-.8 .75V-.1L0 -.75L.8 -.1V.75Z" fill="#e9b949"/><path d="M-.2 .75V.2h.4V.75" fill="' + INK + '"/>',
    cliffs: '<path d="M-.85 .75L-.55 -.6L-.1 -.2L.3 -.75L.85 .75Z" fill="#c0504d"/>',
    ford: '<path d="M-.85 .25q.42 -.25 .85 0t.85 0V.6q-.43 -.2 -.85 0t-.85 0Z" fill="#8fc8e8"/><circle cx="-.4" cy=".05" r=".14" fill="#b8b0a0"/><circle cx=".1" cy=".1" r=".14" fill="#b8b0a0"/><circle cx=".55" cy=".05" r=".14" fill="#b8b0a0"/>',
    dunefort: '<path d="M-.8 .75V-.15h.25v-.25h.3v.25h.5v-.25h.3v.25h.25V.75Z" fill="#e3c08a"/><path d="M-.15 .75V.2a.15 .15 0 0 1 .3 0V.75" fill="' + INK + '"/>',
    startower: '<path d="M-.3 .8V-.3h.6V.8Z" fill="#c9bfe0"/><path d="M-.42 -.3L0 -.8L.42 -.3Z" fill="#7a5fb3"/><path d="M.55 -.8l.07 .17h.18l-.14 .11l.05 .18l-.16 -.1l-.16 .1l.05 -.18l-.14 -.11h.18Z" fill="#ffd34d"/>',
    library: '<path d="M-.75 .7V-.55h1.5V.7Z" fill="#e9dcc0"/><path d="M-.55 -.35v.9M-.25 -.35v.9M.05 -.35v.9M.35 -.35v.9" stroke="#9a6b3f" stroke-width=".14"/>',
    hoops: '<path d="M-.55 .8V-.2M.55 .8V-.45M0 .8V.1" stroke-width=".08"/><circle cx="-.55" cy="-.4" r=".2" fill="none" stroke-width=".09"/><circle cx=".55" cy="-.65" r=".2" fill="none" stroke-width=".09"/><circle cx="0" cy="-.1" r=".2" fill="none" stroke-width=".09"/>',
    oak: '<circle cx="0" cy="-.2" r=".6" fill="#4b6b45"/><path d="M-.1 .8V.2h.2V.8Z" fill="#6b4a32"/>',
    boathouse: '<path d="M-.75 .2V-.3L0 -.8L.75 -.3V.2Z" fill="#c98a6a"/><path d="M-.85 .55q.42 -.2 .85 0t.85 0" stroke="#4fa3d1" stroke-width=".1" fill="none"/>',
    inn: '<path d="M-.7 .75V-.2L0 -.75L.7 -.2V.75Z" fill="#e9dcc0"/><path d="M-.35 .1h.7v.4h-.7Z" fill="#ffd34d"/>',
    wandshop: '<path d="M-.7 .75V-.45h1.4V.75Z" fill="#d8c8ee"/><path d="M-.45 .5L.45 -.25" stroke-width=".12"/><circle cx=".5" cy="-.3" r=".1" fill="#ffd34d"/>',
    stones: '<path d="M-.75 .7V-.2h.3V.7ZM-.15 .7V-.45h.3V.7ZM.45 .7V-.2h.3V.7Z" fill="#b8b0a0"/><path d="M-.8 -.3h1.6" stroke-width=".14"/>',
    // Kite Coast (v1.237.0)
    lighthouse: '<path d="M-.3 .8L-.18 -.4h.36L.3 .8Z" fill="#fff"/><path d="M-.26 .4h.52M-.22 0h.44" stroke="#d9483b" stroke-width=".16"/><path d="M-.25 -.4h.5v-.25h-.5Z" fill="#ffd34d"/><path d="M-.3 -.65L0 -.9L.3 -.65Z" fill="#d9483b"/>',
    windmill: '<path d="M-.3 .8L-.18 -.15h.36L.3 .8Z" fill="#e9dcc0"/><path d="M0 -.3L-.7 -.85M0 -.3L.7 -.85M0 -.3L-.55 .25M0 -.3L.55 .25" stroke-width=".14"/><circle cx="0" cy="-.3" r=".1" fill="#c98a6a"/>',
    kitefield: '<path d="M0 -.85L.45 -.3L0 .2L-.45 -.3Z" fill="#f29a86"/><path d="M0 .2q.2 .2 0 .35t0 .3" fill="none" stroke-width=".07"/><path d="M-.85 .8h1.7" stroke="#7cb342" stroke-width=".14"/>',
    vane: '<path d="M0 .8V-.6" stroke-width=".1"/><path d="M-.6 -.45h1M.4 -.6l.3 .15l-.3 .15ZM-.6 -.62v.34l.25 -.17Z" fill="#c9984a" stroke-width=".07"/><path d="M-.35 .8h.7" stroke-width=".12"/>',
    lookout: '<path d="M-.5 .8L-.35 -.2h.7L.5 .8" fill="none" stroke-width=".1"/><path d="M-.55 -.2h1.1v-.25h-1.1Z" fill="#8a6142"/><path d="M-.45 -.45L0 -.85L.45 -.45Z" fill="#4b6b45"/>',
    sandcastle: '<path d="M-.8 .7V-.05h.25v-.25h.2v.25h.7v-.25h.2v.25h.25V.7Z" fill="#f0d28a"/><path d="M-.15 .7V.25a.15 .15 0 0 1 .3 0V.7" fill="' + INK + '"/><path d="M0 -.3V-.9l.35 .15L0 -.6" fill="#d9483b" stroke-width=".06"/>',
    rockpools: '<ellipse cx="0" cy=".3" rx=".82" ry=".42" fill="#8fc8e8"/><circle cx="-.4" cy="-.15" r=".26" fill="#b8b0a0"/><circle cx=".35" cy="-.25" r=".32" fill="#a39886"/><path d="M-.1 .35l.12 -.12l.12 .12l-.12 .12Z" fill="#f29a86" stroke-width=".05"/>',
    boatyard: '<path d="M-.8 .2h1.6l-.3 .45h-1Z" fill="#c98a6a"/><path d="M0 .2V-.85L.55 .05H0" fill="#fff"/><path d="M-.85 .8q.42 -.15 .85 0t.85 0" stroke="#4fa3d1" stroke-width=".1" fill="none"/>'
  };
  // A wind lane kite (a diamond with a bow tail), centred on x,y, about s tall. col: its colour.
  A.windKite = function (x, y, s, col) {
    var k = s / 2;
    return '<g class="wkite" transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(k) + ')" stroke="' + INK + '" stroke-width=".08" stroke-linejoin="round">' +
      '<path d="M0 -1L.62 -.25L0 .45L-.62 -.25Z" fill="' + (col || '#f29a86') + '"/><path d="M0 -1V.45M-.62 -.25H.62" stroke-width=".05" fill="none"/>' +
      '<path d="M0 .45q.25 .2 0 .38t0 .3" fill="none" stroke-width=".06"/><path d="M-.12 .7l.12 .06l.12 -.06v.14l-.12 -.06l-.12 .06Z" fill="#f7c948" stroke-width=".04"/></g>';
  };
  A.arena = function (n) {
    return '<circle r=".72" fill="#ffe28a"/><text x="0" y=".33" font-size="1" font-weight="800" text-anchor="middle" fill="' + INK + '" stroke="none">' + n + '</text>';
  };
  // The hub's glyph (centred on x,y, about s across), for the 4 worlds.
  A.worldHub = function (m, x, y, s) {
    var g = {
      wilds: '<path d="M0 .8V-.8" stroke-width=".12"/><path d="M-.05 -.7h.7l.2 .17l-.2 .17h-.7ZM.05 -.15h-.7l-.2 .17l.2 .17h.7Z" fill="#f5cd3b"/>',
      shores: '<circle cx="0" cy="-.55" r=".18" fill="none" stroke-width=".1"/><path d="M0 -.37V.75M-.4 -.1h.8M-.65 .25q.15 .5 .65 .5t.65 -.5" fill="none" stroke-width=".12"/>',
      realms: '<path d="M-.75 .75V-.2h.25v-.3h.25v.3h.5v-.3h.25v.3h.25V.75Z" fill="#e9b949"/><path d="M0 -.9V-.4M0 -.9l.35 .12L0 -.66" fill="#c0504d" stroke-width=".07"/>',
      vale: '<path d="M-.45 .8V-.25h.9V.8Z" fill="#c9bfe0"/><path d="M-.6 -.25L0 -.85L.6 -.25Z" fill="#7a5fb3"/><path d="M-.12 .8V.3a.12 .12 0 0 1 .24 0V.8" fill="' + INK + '"/>',
      kite: '<path d="M-.7 .35h1.4l-.25 .4h-.9Z" fill="#5b84c4"/><path d="M0 .35V-.4" stroke-width=".08"/><path d="M.1 -.95L.6 -.45L.1 .05L-.4 -.45Z" fill="#f29a86"/><path d="M-.4 -.45q-.2 .25 -.1 .5" fill="none" stroke-width=".06"/>'
    }[m] || '';
    return '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(s / 2) + ')" stroke="' + INK + '" stroke-width=".08" stroke-linejoin="round" stroke-linecap="round">' + g + '</g>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
