// Pip Swap trunks on screen (v1.236.0, World 8 The Attic Trunk; offline-apps-design/linked-games/phase7-2/attic/). The
// rules are in ps-attic.js. This file draws a trunk (a small wooden chest with a latch in its colour and shape, so the
// colour never stands alone), and adds trunks to the level-type look (window.PSTypesUI): the board, the goal chip and
// words, a square's words, the step words and World 8's card art. Light only. Loads after ps-types-ui.js.
(function () {
  'use strict';
  var A = window.PSArt, TU = window.PSTypesUI, E = window.PipSwap, N = 8;
  // a trunk centred at x, y in a cell of size s, latched with kind k (-1: no latch, the goal chip's plain trunk)
  function trunk(g, x, y, s, k, o) {
    o = o || {};
    var w = s * 0.84, h = s * 0.72, l = x - w / 2, t = y - h / 2 + s * 0.03, lidH = h * 0.38, R = A.roundRect;
    g.save();
    if (o.a != null) g.globalAlpha = o.a;
    if (o.lift) { g.translate(0, -s * 0.12 * o.lift); }
    g.fillStyle = 'rgba(60,35,15,.22)'; g.beginPath(); g.ellipse(x, t + h + s * 0.02, w * 0.48, s * 0.05, 0, 0, 7); g.fill();
    // the box: warm wood with plank lines
    g.fillStyle = '#a8703c'; g.strokeStyle = '#5a3417'; g.lineWidth = Math.max(1.2, s * 0.045);
    g.beginPath(); R(g, l, t + lidH * 0.6, w, h - lidH * 0.6, s * 0.06); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(90,52,23,.45)'; g.lineWidth = Math.max(0.8, s * 0.02);
    g.beginPath(); g.moveTo(l + w * 0.04, t + h * 0.74); g.lineTo(l + w * 0.96, t + h * 0.74); g.stroke();
    // the lid: a rounded top, a shade darker, lifted a little when it opens
    var lt = t - (o.open || 0) * s * 0.16;
    g.fillStyle = '#8f5a2c'; g.strokeStyle = '#5a3417'; g.lineWidth = Math.max(1.2, s * 0.045);
    g.beginPath(); g.moveTo(l, lt + lidH); g.lineTo(l, lt + lidH * 0.45); g.quadraticCurveTo(x, lt - lidH * 0.35, l + w, lt + lidH * 0.45); g.lineTo(l + w, lt + lidH); g.closePath(); g.fill(); g.stroke();
    // brass bands and corners
    g.fillStyle = '#d7a84a'; g.strokeStyle = '#7a5418'; g.lineWidth = Math.max(0.8, s * 0.025);
    [l + w * 0.18, l + w * 0.82].forEach(function (bx) { g.fillRect(bx - s * 0.035, lt + lidH * 0.2, s * 0.07, t + h - lt - lidH * 0.2); g.strokeRect(bx - s * 0.035, lt + lidH * 0.2, s * 0.07, t + h - lt - lidH * 0.2); });
    // the latch: a round plate with the kind's button on it
    if (k >= 0) {
      var ly = t + lidH * 0.95, lr = s * 0.21;
      g.fillStyle = '#f4e6c4'; g.strokeStyle = '#7a5418'; g.lineWidth = Math.max(1, s * 0.035);
      g.beginPath(); g.arc(x, ly, lr, 0, 7); g.fill(); g.stroke();
      A.button(g, k, x, ly, s * 0.36, { plain: true });
    }
    g.restore();
  }
  function trunkIcon(g, x, y, s) { trunk(g, x, y, s * 1.1, -1); }
  // the trunks a level starts with (the rows), so the board can draw a step's trunks from its lint
  function rowsTrunk(S) {
    var def = typeof S.id === 'number' ? E.level(S.id) : null, out = null;
    if (!def || !def.rows.some(function (r) { return /[0-5]/.test(r); })) return null;
    out = []; def.rows.forEach(function (row) { for (var c = 0; c < N; c++) out.push(row[c] >= '0' && row[c] <= '5' ? +row[c] + 1 : 0); });
    return out;
  }
  var KIND = function (k) { return A.KINDS[k].name.toLowerCase(); };
  var T0 = { id: null, a: null };
  function first(S) { if (T0.id !== S.id) { T0.id = S.id; T0.a = rowsTrunk(S); } return T0.a; }

  var view = TU.view, over = TU.over, cell = TU.cell, icon = TU.icon, words = TU.words, left = TU.left, count = TU.count, summary = TU.summary, art = TU.worldArt;
  TU.view = function (o, from) { o = view(o, from); if (from.trunk) o.trunk = from.trunk.slice(); return o; };
  // on top of the lint art: a trunk where the board (a step's, or the game's) still has it shut
  TU.over = function (g, S, b, ox, oy, s) {
    var t0 = S.trunk ? first(S) : null;
    if (t0) {
      var tr = b.trunk || null, lint = b.lint || S.lint, mold = b.mold || S.mold || [];
      for (var i = 0; i < N * N; i++) {
        if (!S.mask[i] || !t0[i]) continue;
        var shut = tr ? tr[i] : lint[i] && !mold[i];
        if (shut) trunk(g, ox + (i % N) * s + s / 2, oy + Math.floor(i / N) * s + s / 2, s, t0[i] - 1);
      }
    }
    over(g, S, b, ox, oy, s);
  };
  TU.cell = function (S, i, bits) {
    if (S.trunk && S.trunk[i]) { var nm = KIND(S.trunk[i] - 1).split(' '); bits.push('a ' + nm[0] + ' trunk with a ' + nm[1] + ' latch: match ' + nm[0] + ' next to it to open it'); }
    cell(S, i, bits);
  };
  TU.icon = function (x, t, s) { if (t === 'trunk') { trunkIcon(x, s / 2, s / 2, s); return true; } return icon(x, t, s); };
  TU.words = function (q) { if (q.t === 'trunk') return q.n === 1 ? 'open the trunk' : 'open ' + q.n + ' trunks'; return words(q); };
  TU.left = function (q, l) { if (q.t === 'trunk') return l + (l === 1 ? ' trunk' : ' trunks'); return left(q, l); };
  TU.count = function (S, ev, q) { if (q.t === 'trunk') return ev.type === 'clear' && ev.trunk ? ev.trunk.length : 0; return count(S, ev, q); };
  TU.summary = function (steps) {
    var n = 0; steps.forEach(function (s) { if (s.type === 'clear' && s.trunk) n += s.trunk.length; });
    var w = summary(steps);
    return n ? w.concat([n === 1 ? 'A trunk opened!' : n + ' trunks opened!']) : w;
  };
  TU.BG.push('#d9c3a0');
  TU.worldArt = function (x, wi, W, H) {
    if (wi === 7) { trunk(x, W * 0.11, H * 0.25, 34, 0); trunk(x, W * 0.89, H * 0.25, 34, 3); }
    art(x, wi, W, H);
  };
  window.PSAtticUI = { trunk: trunk, trunkIcon: trunkIcon, rowsTrunk: rowsTrunk };
})();
