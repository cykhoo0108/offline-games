// Chess puzzles: the board drawing (DOM only, no rules). 64 square buttons as in the game (chess.css), our own ink
// pieces (the #cp-* symbols in the page), marks for the selected piece, targets, last move, check, a good or wrong
// move, the hint, and arrows. flip: Black at the bottom. A small SVG board for the list (mini).
(function () {
  'use strict';
  var CODE = ['', 'p', 'n', 'b', 'r', 'q', 'k'], NAME = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
  function name(sq) { return 'abcdefgh'[sq & 7] + (8 - (sq >> 4)); }
  function pieceSvg(pc, cls) {
    return '<svg class="pc ' + (pc & 8 ? 'b' : 'w') + (cls ? ' ' + cls : '') + '" viewBox="0 0 45 45" aria-hidden="true"><use href="#cp-' + CODE[pc & 7] + '"/></svg>';
  }
  function pieceName(pc) { return (pc & 8 ? 'Black ' : 'White ') + NAME[pc & 7]; }

  function mount(el) {
    var sqs = [];
    for (var v = 0; v < 64; v++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sq'; b.tabIndex = -1;
      b.style.left = (v % 8) * 12.5 + '%'; b.style.top = Math.floor(v / 8) * 12.5 + '%';
      el.appendChild(b);
      sqs.push(b);
    }
    var ar = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ar.setAttribute('class', 'cpz-arrows'); ar.setAttribute('viewBox', '0 0 8 8'); ar.setAttribute('aria-hidden', 'true');
    el.appendChild(ar);
    var V = { sqs: sqs, flip: false, focus: 52, el: el };
    // The square shown at view cell v (0 = top left), and back.
    V.sqAt = function (v) { var r = v >> 3, f = v & 7; if (V.flip) { r = 7 - r; f = 7 - f; } return r * 16 + f; };
    V.viewOf = function (sq) { var r = sq >> 4, f = sq & 7; if (V.flip) { r = 7 - r; f = 7 - f; } return r * 8 + f; };
    V.cell = function (sq) { return sqs[V.viewOf(sq)]; };
    // b: the 0x88 board; mk: { sel, tgt: {sq: 1}, cap: {sq: 1}, last: [f, t], check, good, bad, hint, hintT, arrows: [[f, t, kind]] }
    V.draw = function (b, mk) {
      mk = mk || {};
      for (var v = 0; v < 64; v++) {
        var sq = V.sqAt(v), cell = sqs[v], pc = b[sq], r = sq >> 4, f = sq & 7, t = mk.tgt && mk.tgt[sq], cap = t && mk.cap && mk.cap[sq];
        cell.dataset.sq = name(sq);
        cell.className = 'sq' + ((r + f) % 2 ? ' dk' : '') + (sq === mk.sel ? ' sel' : '') + (t ? ' tgt' + (cap ? ' cap' : '') : '') +
          (mk.last && (sq === mk.last[0] || sq === mk.last[1]) ? ' last' : '') + (sq === mk.check ? ' check' : '') +
          (sq === mk.good ? ' good' : '') + (sq === mk.bad ? ' bad' : '') + (sq === mk.hint ? ' hint' : '') + (sq === mk.hintT ? ' hint-t' : '');
        var h = pc ? pieceSvg(pc) : '';
        if ((v & 7) === 0) h += '<span class="coord cr" aria-hidden="true">' + (8 - r) + '</span>';
        if (v >= 56) h += '<span class="coord cf" aria-hidden="true">' + 'abcdefgh'[f] + '</span>';
        if (cell.innerHTML !== h) cell.innerHTML = h;
        cell.tabIndex = v === V.focus ? 0 : -1;
        cell.setAttribute('aria-label', (pc ? pieceName(pc) : 'empty') + ', ' + name(sq) + (sq === mk.sel ? ', selected' : '') +
          (t ? (cap ? ', take' : ', move here') : '') + (sq === mk.hint ? ', hint: move this piece' : '') + (sq === mk.hintT ? ', hint: to here' : ''));
      }
      ar.innerHTML = (mk.arrows || []).map(function (a) { return arrow(a[0], a[1], a[2]); }).join('');
    };
    function xy(sq) { var v = V.viewOf(sq); return [(v & 7) + 0.5, (v >> 3) + 0.5]; }
    function arrow(f, t, kind) {
      var a = xy(f), z = xy(t), dx = z[0] - a[0], dy = z[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / l, uy = dy / l;
      var e = [z[0] - ux * 0.28, z[1] - uy * 0.28], s = [a[0] + ux * 0.22, a[1] + uy * 0.22];
      var hx = e[0] + ux * 0.2, hy = e[1] + uy * 0.2, px = -uy * 0.17, py = ux * 0.17;
      var d = 'M' + s[0].toFixed(2) + ' ' + s[1].toFixed(2) + 'L' + e[0].toFixed(2) + ' ' + e[1].toFixed(2);
      return '<g class="' + kind + '"><path class="case" d="' + d + '"/><path class="shaft" d="' + d + '"/>' +
        '<path class="head" d="M' + hx.toFixed(2) + ' ' + hy.toFixed(2) + 'L' + (e[0] - ux * 0.12 + px).toFixed(2) + ' ' + (e[1] - uy * 0.12 + py).toFixed(2) +
        'L' + (e[0] - ux * 0.12 - px).toFixed(2) + ' ' + (e[1] - uy * 0.12 - py).toFixed(2) + 'z"/></g>';
    }
    // A short slide of the piece now on `to`, from `from` (a move or a take-back). Off with reduced motion.
    V.slide = function (from, to, ms) {
      var cell = V.cell(to), pc = cell && cell.querySelector('.pc');
      if (!pc || window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches || (window.FX && !FX.on())) return;
      var a = V.viewOf(from), z = V.viewOf(to), dx = ((a & 7) - (z & 7)) * 100, dy = ((a >> 3) - (z >> 3)) * 100;
      pc.style.transition = 'none'; pc.style.transform = 'translate(' + dx + '%,' + dy + '%)';
      void pc.offsetWidth;
      pc.style.transition = 'transform ' + (ms || 220) + 'ms cubic-bezier(.3,.7,.3,1)'; pc.style.transform = '';
    };
    return V;
  }
  // A small board picture (SVG) for the list: squares and plain piece letters as small discs.
  function mini(b, flip, label) {
    var h = '<svg class="cpz-mini" viewBox="0 0 8 8" role="img" aria-label="' + (label || 'Board') + '">';
    for (var v = 0; v < 64; v++) {
      var r = v >> 3, f = v & 7, sq = flip ? (7 - r) * 16 + (7 - f) : r * 16 + f, pc = b[sq];
      h += '<rect class="' + ((r + f) % 2 ? 'd' : 'l') + '" x="' + f + '" y="' + r + '" width="1" height="1"/>';
      if (pc) h += '<use href="#cp-' + CODE[pc & 7] + '" class="' + (pc & 8 ? 'b' : 'w') + '" x="' + (f + 0.04) + '" y="' + (r + 0.04) + '" width=".92" height=".92"/>';
    }
    return h + '</svg>';
  }
  window.CPZBoard = { mount: mount, mini: mini, name: name, pieceSvg: pieceSvg, pieceName: pieceName, NAME: NAME };
})();
