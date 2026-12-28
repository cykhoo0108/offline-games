// Chinese Chess puzzles: the board view (the same paper board, points and discs as the game, xiangqi.css).
// Draws a board of letters with marks; knows no puzzle rules. Red is always at the bottom.
(function () {
  'use strict';
  var X = window.Xiangqi, ART = window.XiangqiArt;
  var SIDE = { r: 'Red', b: 'Black' }, FILES = 'abcdefghi';

  function lines() {
    var P = function (c, r) { return (5 + 10 * c) + ',' + (5 + 10 * r); }, d = '', mk = '', i;
    for (i = 0; i < 10; i++) d += 'M' + P(0, i) + 'H85';
    for (i = 1; i < 8; i++) d += 'M' + P(i, 0) + 'V45M' + P(i, 5) + 'V95';
    d += 'M' + P(3, 0) + 'L' + P(5, 2) + 'M' + P(5, 0) + 'L' + P(3, 2) + 'M' + P(3, 7) + 'L' + P(5, 9) + 'M' + P(5, 7) + 'L' + P(3, 9);
    [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]].forEach(function (p) {
      var x = 5 + 10 * p[0], y = 5 + 10 * p[1];
      [-1, 1].forEach(function (sx) {
        if ((p[0] === 0 && sx < 0) || (p[0] === 8 && sx > 0)) return;
        [-1, 1].forEach(function (sy) { mk += 'M' + (x + sx * 3.4) + ',' + (y + sy * 1.2) + 'H' + (x + sx * 1.2) + 'V' + (y + sy * 3.4); });
      });
    });
    return '<svg class="lines" viewBox="0 0 90 100" aria-hidden="true"><rect class="ln frame" x="5" y="5" width="80" height="90"/>' +
      '<path class="ln" d="' + d + '"/><path class="ln mk" d="' + mk + '"/>' +
      '<text x="25" y="51.8" text-anchor="middle">\u695a\u3000\u6cb3</text><text x="65" y="51.8" text-anchor="middle">\u6f22\u3000\u754c</text></svg>';
  }
  function disc(p) {
    var el = document.createElement('span');
    el.className = 'pc ' + X.side(p);
    el.dataset.p = p;
    el.innerHTML = '<i></i>' + ART.use(p.toLowerCase());
    el.firstChild.textContent = X.GLYPH[p];
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  function name(p) { return SIDE[X.side(p)] + ' ' + X.NAME[p.toLowerCase()]; }
  function where(i) { return FILES[i % 9] + (10 - Math.floor(i / 9)); }
  // A small still board (the daily card), as an SVG string.
  function mini(board, label) {
    var h = '<svg class="xqp-mini" viewBox="0 0 90 100" role="img" aria-label="' + label + '"><rect class="mb" x="0" y="0" width="90" height="100"/>' +
      '<rect class="ml fr" x="5" y="5" width="80" height="90"/><path class="ml" d="';
    for (var i = 0; i < 10; i++) h += 'M5,' + (5 + 10 * i) + 'H85';
    for (i = 1; i < 8; i++) h += 'M' + (5 + 10 * i) + ',5V45M' + (5 + 10 * i) + ',55V95';
    h += 'M35,5L55,25M55,5L35,25M35,75L55,95M55,75L35,95"/>';
    board.forEach(function (p, j) {
      if (!p) return;
      var x = 5 + 10 * (j % 9), y = 5 + 10 * Math.floor(j / 9);
      h += '<circle class="md ' + X.side(p) + '" cx="' + x + '" cy="' + y + '" r="4.3"/><text class="mt ' + X.side(p) + '" x="' + x + '" y="' + (y + 2.1) + '" text-anchor="middle">' + X.GLYPH[p] + '</text>';
    });
    return h + '</svg>';
  }

  function mount(el) {
    el.innerHTML = lines();
    document.body.insertAdjacentHTML('afterbegin', ART.sprite());
    var arrows = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrows.setAttribute('class', 'arrows'); arrows.setAttribute('viewBox', '0 0 90 100'); arrows.setAttribute('aria-hidden', 'true');
    el.appendChild(arrows);
    var pts = [];
    for (var i = 0; i < 90; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pt'; b.tabIndex = -1; b.dataset.i = String(i);
      b.style.left = (i % 9) * 100 / 9 + '%'; b.style.top = Math.floor(i / 9) * 10 + '%';
      el.appendChild(b); pts.push(b);
    }
    var xy = function (i) { return [5 + 10 * (i % 9), 5 + 10 * Math.floor(i / 9)]; };
    var V = {
      pts: pts, focus: 85,
      // marks: { sel, tgt: [], last: [f, t], check, good, bad, hint, hintT, arrows: [[f, t, cls]] }
      draw: function (board, mk) {
        mk = mk || {};
        var tg = mk.tgt || [];
        pts.forEach(function (pt, i) {
          var p = board[i], had = pt.firstChild;
          if (!had || had.dataset.p !== p) { pt.textContent = ''; if (p) pt.appendChild(disc(p)); }
          var t = tg.indexOf(i) >= 0;
          pt.className = 'pt' + (i === mk.sel ? ' sel' : '') + (t ? ' tgt' + (p ? ' cap' : '') : '') +
            (mk.last && (i === mk.last[0] || i === mk.last[1]) ? ' last' : '') + (i === mk.check ? ' check' : '') +
            (i === mk.good ? ' good' : '') + (i === mk.bad ? ' bad' : '') + (i === mk.hint ? ' hint' : '') + (i === mk.hintT ? ' hint-t' : '');
          pt.tabIndex = i === V.focus ? 0 : -1;
          pt.setAttribute('aria-label', (p ? name(p) : 'empty') + ', ' + where(i) + (i === mk.sel ? ', selected' : '') +
            (t ? (p ? ', capture' : ', move here') : '') + (i === mk.hint ? ', hint: move this piece' : '') + (i === mk.hintT ? ', hint: to here' : ''));
        });
        var h = '';
        (mk.arrows || []).forEach(function (a) {
          var p = xy(a[0]), q = xy(a[1]), len = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
          if (len < 15) return;   // a one-point step: the last-move corners say enough
          var sx = p[0] + ux * 4.6, sy = p[1] + uy * 4.6, ex = q[0] - ux * 5.2, ey = q[1] - uy * 5.2, bx = ex - ux * 2.6, by = ey - uy * 2.6;
          var n = function (v) { return v.toFixed(2); }, d = 'M' + n(sx) + ' ' + n(sy) + 'L' + n(bx) + ' ' + n(by);
          h += '<g class="arrow ' + a[2] + '"><path class="case" d="' + d + '"/><path class="shaft" pathLength="1" d="' + d + '"/>' +
            '<path class="head" d="M' + n(ex) + ' ' + n(ey) + 'L' + n(bx - uy * 1.5) + ' ' + n(by + ux * 1.5) + 'L' + n(bx + uy * 1.5) + ' ' + n(by - ux * 1.5) + 'Z"/></g>';
        });
        if (arrows._h !== h) { arrows.innerHTML = h; arrows._h = h; }
      },
      // Slide the disc now on `to` in from `from` (after the board is drawn). Effects only.
      slide: function (from, to, ms, delay) {
        var FX = window.FX, pc = pts[to].querySelector('.pc');
        if (!pc || !pc.animate || !FX || !FX.on()) return;
        if (FX.reduced()) { pc.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: delay || 0, fill: 'backwards' }); return; }
        var r0 = pts[from].getBoundingClientRect(), r1 = pts[to].getBoundingClientRect();
        pts[to].classList.add('landing');
        var a = pc.animate([{ transform: 'translate(' + (r0.left - r1.left) + 'px, ' + (r0.top - r1.top) + 'px)' },
          { transform: 'translate(0, 0) scale(1.06)', offset: 0.8 }, { transform: 'none' }],
        { duration: ms || 240, delay: delay || 0, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'backwards' });
        var done = function () { pts[to].classList.remove('landing'); };
        a.onfinish = done; a.oncancel = done;
      }
    };
    return V;
  }
  window.XQPBoard = { mount: mount, mini: mini, name: name, where: where };
})();
