// Chinese chess, Dry Plain board scenery (v1.229.0, offline-apps-design/xiangqi-modern/scenery mock B; a Collection look).
// Sand, rocks and dry tufts on cell centres, a river right across with stepping stones on two files, reeds, a tent at
// each palace corner and a flag. Our own SVG in the board's 0 0 90 100 space (points at 5+10c, 5+10r); xiangqi-looks.css
// colours it (day, and night in the dark theme) and shows it only on .xq.bd-dryplain. Drawings stay off the points.
(function (root) {
  'use strict';
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function f(n) { return String(+n.toFixed(2)); }
  function cells() {
    var out = [], c, r;
    for (r = 0; r < 9; r++) for (c = 0; c < 8; c++) {
      if (r === 4 || ((r < 2 || r > 6) && (c === 3 || c === 4))) continue;
      out.push([10 + 10 * c, 10 + 10 * r]);
    }
    return out;
  }
  function tuft(x, y) {
    var s = 0.7;
    return 'M' + f(x - 1.1 * s) + ',' + f(y + 0.9 * s) + 'q' + f(0.1 * s) + ',' + f(-1.3 * s) + ' ' + f(-0.7 * s) + ',' + f(-2 * s) +
      'M' + f(x) + ',' + f(y + 0.9 * s) + 'q0,' + f(-1.6 * s) + ' ' + f(0.3 * s) + ',' + f(-2.5 * s) +
      'M' + f(x + 1.1 * s) + ',' + f(y + 0.9 * s) + 'q' + f(-0.1 * s) + ',' + f(-1.3 * s) + ' ' + f(0.7 * s) + ',' + f(-2 * s);
  }
  function rock(x, y) { return '<path class="dp-rk" d="M' + f(x - 1.4) + ',' + f(y + 0.7) + 'l.4,-1.3l1.2,-.6l1.2,.5l.4,1.4z"/>'; }
  function stones(x) { return [47.4, 50, 52.6].map(function (y, i) { return '<ellipse class="dp-sn" cx="' + f(x + (i - 1) * 0.8) + '" cy="' + f(y) + '" rx="1.5" ry="1"/>'; }).join(''); }
  function tent(x, y) { return '<path class="dp-tn" d="M' + f(x) + ',' + f(y - 1.8) + 'l1.8,1.8l-1.8,1.8l-1.8,-1.8z"/><path class="dp-tr" d="M' + f(x) + ',' + f(y - 1.8) + 'v3.6"/>'; }
  function reeds(x, d) {
    var s = '', i;
    for (i = 0; i < 3; i++) s += 'M' + f(x + d * i * 0.9) + ',' + f(53.4 - i * 0.3) + 'q' + f(d * 0.3) + ',-2 ' + f(d * 0.1) + ',' + f(-4 + i * 0.4);
    return '<path class="dp-rd" d="' + s + '"/>';
  }
  function flag(x, y, side, dir) {
    return '<g class="sc-fg ' + side + '"><path class="dp-pole" d="M' + x + ',' + f(y + 2.6) + 'V' + f(y - 2.6) + '"/><path class="sc-pn" d="M' + x + ',' + f(y - 2.6) + 'l' + f(dir * 2.8) + ',.8l' + f(-dir * 2.8) + ',.9z"/></g>';
  }
  // The .dry group of the board SVG: under the lines, Dry Plain only.
  function dry() {
    var s = '<g class="dry">', d = '', w = '', r;
    cells().forEach(function (p, i) { var x = rnd(i + 9); if (x < 0.18) s += rock(p[0], p[1]); else if (x < 0.36) d += tuft(p[0], p[1]); });
    s += '<path class="dp-tf" d="' + d + '"/>';
    s += '<rect class="dp-pal" x="35" y="5" width="20" height="20"/><rect class="dp-pal" x="35" y="75" width="20" height="20"/>';
    s += '<rect class="dp-bank" x="0" y="44.2" width="90" height="11.6" rx="1"/><rect class="dp-rv" x="0" y="45" width="90" height="10"/>';
    for (r = 0; r < 4; r++) w += 'M' + (9 + r * 20) + ',48.2q2.5,-1.4 5,0t5,0M' + (14 + r * 20) + ',52q2.5,-1.4 5,0t5,0';
    s += '<path class="dp-wv" d="' + w + '"/>' + stones(15) + stones(75) + reeds(1.2, 1) + reeds(88.8, -1);
    s += tent(20, 10) + tent(70, 10) + tent(20, 90) + tent(70, 90);
    s += flag(30, 10, 'top', -1) + flag(60, 10, 'top', 1) + flag(30, 90, 'bot', -1) + flag(60, 90, 'bot', 1);
    return s + '</g>';
  }
  var api = { dry: dry };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XQDryPlain = api;
})(this);
