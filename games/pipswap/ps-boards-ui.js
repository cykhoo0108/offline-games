// Pip Swap boards on screen (v1.264.0, offline-apps-design/new-ideas/swap-layouts/): the art and words for the Turntable
// and the Bobbin Core (ps-turn.js), the Tilt Table and the Seesaw (ps-gravity.js), the Tape Feed (ps-tape.js), the Sleeve
// (ps-sleeve.js) and Dust Sheets (ps-dust.js). Wraps window.PSBossUI (the boss look) and PSTypesUI.view / pad / icon, so
// ui/*.js call it at the same points. Light mode only. No images, no fonts.
(function () {
  'use strict';
  var E = window.PipSwap, A = window.PSArt, BU = window.PSBossUI, TU = window.PSTypesUI, N = E.N;
  var BLUE = '#24548a', RED = '#b3201e';
  var ARROW = ['\u2193', '\u2190', '\u2191', '\u2192'], SIDE = ['down', 'left', 'up', 'right'];
  function kind(S) { return S.spin ? 'spin' : S.core ? 'core' : S.tilt ? 'tilt' : S.seam ? 'seam' : S.tape ? 'tape' : S.wrap ? 'wrap' : S.sheet ? 'sheets' : ''; }
  // a small blue chevron pointing along (dr, dc)
  function chev(g, x, y, s, d, col, a) {
    g.save(); g.translate(x, y); g.rotate(Math.atan2(d[0], d[1])); g.globalAlpha = a == null ? 0.75 : a; g.fillStyle = col || BLUE;
    g.beginPath(); g.moveTo(s * 0.16, 0); g.lineTo(-s * 0.08, -s * 0.14); g.lineTo(-s * 0.08, s * 0.14); g.closePath(); g.fill(); g.restore();
  }
  // a dust sheet: a pale cloth with soft folds and a ?, so a hidden square never reads as a button
  function sheet(g, x, y, s, lift) {
    var h = s / 2 - 1;
    g.save(); g.fillStyle = '#d9d2c4'; g.strokeStyle = '#8f8474'; g.lineWidth = 1.2;
    g.beginPath();
    if (lift) { g.globalAlpha = 1 - lift; g.translate(0, -s * 0.3 * lift); }
    g.rect(x - h, y - h, h * 2, h * 2); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(90,80,60,.28)'; g.beginPath(); g.moveTo(x - h * 0.6, y - h); g.quadraticCurveTo(x - h * 0.3, y, x - h * 0.7, y + h); g.moveTo(x + h * 0.4, y - h); g.quadraticCurveTo(x + h * 0.7, y, x + h * 0.3, y + h); g.stroke();
    g.fillStyle = '#6f6555'; g.font = '700 ' + Math.max(12, Math.round(s * 0.36)) + 'px Georgia,serif'; /* fs-ok: canvas art, 12 px floor */
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, y + 1);
    g.restore();
  }
  function shears(g, x, y, s) {
    g.save(); g.strokeStyle = '#333'; g.fillStyle = '#c7cbd3'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, y - s * 0.08); g.lineTo(x + s * 0.26, y - s * 0.34); g.lineTo(x + s * 0.3, y - s * 0.28); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x, y + s * 0.08); g.lineTo(x + s * 0.26, y + s * 0.34); g.lineTo(x + s * 0.3, y + s * 0.28); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = RED; g.beginPath(); g.arc(x, y, s * 0.07, 0, 7); g.fill(); g.restore();
  }
  function frame(g, S, ox, oy, s) {
    var C = S.core, x = ox + C.c * s, y = oy + C.r * s, w = C.n * s;
    g.save(); g.strokeStyle = '#a0743c'; g.lineWidth = 5; g.strokeRect(x - 1, y - 1, w + 2, w + 2);
    g.strokeStyle = '#e9cf6c'; g.lineWidth = 2; g.strokeRect(x - 1, y - 1, w + 2, w + 2); g.restore();
  }
  // the words over the board: what the board does next
  function trick(S) {
    var k = kind(S), n;
    if (k === 'spin') { n = E.spinIn(S); return '\u21bb ' + (n === 1 ? 'Turns after this move' : 'Turns in ' + n); }
    if (k === 'core') return '\u21bb Core turns every move \u00b7 stitch ' + (S.core.turns % 2 ? 'up' : 'flat');
    if (k === 'tilt') { n = E.tiltIn(S); return ARROW[S.tilt.dir] + ' Falls ' + SIDE[S.tilt.dir] + ' \u00b7 next ' + ARROW[(S.tilt.dir + 1) % 4] + ' in ' + n; }
    if (k === 'seam') return '\u2193 left \u00b7 right \u2191';
    if (k === 'tape') return '\u2192 Tape moves 1 a move';
    if (k === 'wrap') return '\u21c4 Edges join';
    if (k === 'sheets') { n = E.sheets(S); return n + (n === 1 ? ' sheet left' : ' sheets left'); }
    return '';
  }
  function trickEl(S) {
    var el = document.getElementById('trick'); if (!el) return;
    var t = trick(S);
    if (el.textContent !== t) el.textContent = t;
    if (el.hidden !== !t) el.hidden = !t;
  }

  var over = BU.over, cell = BU.cell, tag = BU.tag, build = BU.build, summary = BU.summary;
  BU.under = function (g, S, b, ox, oy, s) {
    var i, W = N * s, H = N * s;
    if (S.tape) {
      var y = oy + Math.floor(S.tape.cells[0] / N) * s;
      g.save(); g.fillStyle = 'rgba(239,215,122,.85)'; g.fillRect(ox, y + 2, W, s - 4);
      g.strokeStyle = 'rgba(107,90,42,.7)'; g.lineWidth = 1;
      for (i = 0; i <= W; i += s / 5) { g.beginPath(); g.moveTo(ox + i, y + 2); g.lineTo(ox + i, y + 2 + ((Math.round(i / (s / 5)) % 5) ? 4 : 8)); g.stroke(); }
      g.restore();
    }
    if (S.seam) { g.save(); g.fillStyle = 'rgba(36,84,138,.07)'; g.fillRect(ox + S.seam * s, oy, (N - S.seam) * s, H); g.restore(); }
    if (S.wrap) {
      g.save(); g.fillStyle = 'rgba(60,40,20,.10)'; g.fillRect(ox, oy, s * 0.35, H); g.fillRect(ox + W - s * 0.35, oy, s * 0.35, H); g.restore();
    }
  };
  BU.over = function (g, S, b, ox, oy, s) {
    over(g, S, b, ox, oy, s);
    var i, H = N * s;
    if (S.core) frame(g, S, ox, oy, s);
    if (S.seam) {
      var x = ox + S.seam * s;
      g.save(); g.strokeStyle = RED; g.lineWidth = 3; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(x, oy - 2); g.lineTo(x, oy + H + 2); g.stroke(); g.restore();
      for (i = 0; i < N; i++) { if (S.mask[i]) chev(g, ox + i % N * s + s / 2, oy + s * 0.18, s, [1, 0], BLUE, 0.35); }
    }
    if (S.tilt) {
      // chevrons on the down edge, pointing out
      var d = E.DIRS[S.tilt.dir];
      E.exits(S).forEach(function (j) { chev(g, ox + (j % N) * s + s / 2 + d[1] * s * 0.32, oy + Math.floor(j / N) * s + s / 2 + d[0] * s * 0.32, s, d, BLUE, 0.55); });
    }
    if (S.tape) { var last = S.tape.cells[S.tape.cells.length - 1]; shears(g, ox + (last % N) * s + s * 0.66, oy + Math.floor(last / N) * s + s / 2, s); }
    if (S.wrap) for (var r = 0; r < N; r++) if (S.mask[r * N] && S.mask[r * N + N - 1]) { chev(g, ox + s * 0.12, oy + r * s + s / 2, s * 0.8, [0, -1], '#b8860b', 0.6); chev(g, ox + N * s - s * 0.12, oy + r * s + s / 2, s * 0.8, [0, 1], '#b8860b', 0.6); }
    var sh = b.sheet || S.sheet;
    if (sh) for (i = 0; i < N * N; i++) if (S.mask[i] && sh[i]) sheet(g, ox + (i % N) * s + s / 2, oy + Math.floor(i / N) * s + s / 2, s, 0);
    trickEl(S);
  };
  BU.cell = function (S, i, bits) {
    if (S.sheet && S.sheet[i]) { bits.length = 0; bits.push('under a dust sheet'); return; }
    cell(S, i, bits);
    var c = i % N;
    if (S.core && E.inCore(S, i)) bits.push('in the turning core');
    if (S.tape && S.tape.cells.indexOf(i) >= 0) bits.push(i === S.tape.cells[N - 1] ? 'on the tape, next to the shears' : 'on the tape');
    if (S.seam) bits.push(c < S.seam ? 'falls down' : 'falls up');
    if (S.wrap && (c === 0 || c === N - 1)) bits.push('joins column ' + (c === 0 ? N : 1));
  };
  BU.tag = function (s) {
    if (s.type === 'spin') return 'The tin turns!';
    if (s.type === 'core') return '';
    if (s.type === 'tilt') return 'Tilt ' + ARROW[s.dir];
    if (s.type === 'tape' && s.cut >= 0) return 'Snip!';
    return tag(s);
  };
  // a point on a quarter turn: (r, c) about the centre (cr, cc), t of 90 degrees to the right
  function arc(r, c, cr, cc, t) { var a = t * Math.PI / 2, dr = r - cr, dc = c - cc; return [cr + dc * Math.sin(a) + dr * Math.cos(a), cc + dc * Math.cos(a) - dr * Math.sin(a)]; }
  BU.build = function (s, ui, key, fx) {
    if (s.type === 'spin') { ui.swapFelt = 1e9; return 0.8; }   // ui/steps.js turns the whole drawing (ui.spinT)
    if (s.type === 'core') {
      var C = ui.S.core, cr = C.r + (C.n - 1) / 2, cc = C.c + (C.n - 1) / 2;
      s.cells.forEach(function (i) {
        var v = ui.view.p[i]; ui.cover[i] = 1; if (v < 0) return;
        var p = E.rc(i), ks = [];
        for (var k = 0; k <= 3; k++) { var q = arc(p[0], p[1], cr, cc, k / 3); ks.push(key(k * 0.16, q[0], q[1], { e: k ? 'in' : undefined })); }
        ks[1].e = 'in'; ks[3].e = 'out';
        ui.spr.push({ v: v, keys: ks });
      });
      ui.swapFelt = 0.48;
      return 0.5;
    }
    if (s.type === 'tilt') { ui.swapFelt = 0; return 0.35; }
    if (s.type === 'tape') {
      s.moves.forEach(function (m) { var a = E.rc(m[0]), b = E.rc(m[1]); ui.cover[m[0]] = ui.cover[m[1]] = 1; ui.spr.push({ v: ui.view.p[m[0]], keys: [key(0, a[0], a[1]), key(0.3, b[0], b[1], { e: 'swap' })] }); });
      if (s.cut >= 0) { var c0 = E.rc(s.cut); ui.cover[s.cut] = 1; ui.spr.push({ v: s.v, keys: [key(0, c0[0], c0[1]), key(0.3, c0[0], c0[1] + 0.8, { s: 0.5, a: 0, e: 'in' })] }); fx('snip', 0.2, s.cut, { life: 0.35 }); }
      var c1 = E.rc(s.inAt); ui.cover[s.inAt] = 1; ui.spr.push({ v: s.inV, keys: [key(0, c1[0], c1[1] - 0.8, { a: 0 }), key(0.3, c1[0], c1[1], { e: 'out' })] });
      ui.swapFelt = 0.3;
      return 0.32;
    }
    if (s.sheet && s.sheet.length && s.type === 'clear') s.sheet.forEach(function (i) { fx('gleam', 0.1, i, { life: 0.4 }); });
    return build(s, ui, key, fx);
  };
  BU.summary = function (steps) {
    var w = summary(steps);
    var sp = steps.filter(function (s) { return s.type === 'spin'; }).length;
    if (sp) w.push('The tin turned a quarter to the right.');
    if (steps.some(function (s) { return s.type === 'core'; })) w.push('The core turned.');
    var t = steps.filter(function (s) { return s.type === 'tilt'; }).pop();
    if (t) w.push('The table tips ' + SIDE[t.dir] + '.');
    var cut = steps.filter(function (s) { return s.type === 'tape' && s.cut >= 0; }).length;
    if (cut) w.push('The shears cut ' + (cut === 1 ? 'one' : cut) + '.');
    var lifted = steps.reduce(function (n, s) { return n + (s.sheet ? s.sheet.length : 0); }, 0);
    if (lifted) w.push(lifted === 1 ? 'A sheet lifted.' : lifted + ' sheets lifted.');
    return w;
  };
  // the words for the next turn, for the live line after a move
  BU.next = function (S) {
    var k = kind(S), n;
    if (k === 'spin') { n = E.spinIn(S); return n === 1 ? 'The tin turns after the next move.' : 'The tin turns in ' + n + ' moves.'; }
    if (k === 'tilt') { n = E.tiltIn(S); return 'Falls ' + SIDE[S.tilt.dir] + '; it tips ' + SIDE[(S.tilt.dir + 1) % 4] + ' in ' + n + (n === 1 ? ' move.' : ' moves.'); }
    if (k === 'core') return S.core.turns % 2 ? 'The stitch stands up.' : 'The stitch lies flat.';
    return '';
  };
  BU.kind = kind; BU.trick = trick;
  BU.art.sheet = sheet; BU.art.shears = shears; BU.art.chev = chev;
  // the view of a step keeps its sheets; the frame round the board makes room for side art
  var view = TU.view, pad = TU.pad, icon = TU.icon, words = TU.words, left = TU.left, count = TU.count;
  TU.words = function (q) { if (q.t === 'sheet') return q.n === 1 ? 'lift the dust sheet' : 'lift ' + q.n + ' dust sheets'; return words(q); };
  TU.left = function (q, l) { if (q.t === 'sheet') return l + (l === 1 ? ' sheet' : ' sheets'); return left(q, l); };
  TU.count = function (S, ev, q) {
    if (q.t === 'sheet') return ev.type === 'clear' && ev.sheet ? ev.sheet.length : 0;
    if (ev.type === 'tape') return q.t === 'knot' ? ev.knots.length : q.t === 'collect' ? ev.kinds[q.k] : q.t === 'bobbin' ? ev.bob : q.t === 'thimble' && E.isThimble(ev.v) ? 1 : 0;
    return count(S, ev, q);
  };
  TU.view = function (o, from) { o = view(o, from); if (from.sheet) o.sheet = from.sheet.slice(); return o; };
  TU.pad = function (S) { return Math.max(pad(S), S.tape || S.wrap ? 0.3 : 0); };
  TU.icon = function (x, t, s) { if (t === 'sheet') { sheet(x, s / 2, s / 2, s * 0.9, 0); return true; } return icon(x, t, s); };
})();
