// Pip Swap: the one-screen tip the first time a new board is played (v1.264.0, offline-apps-design/new-ideas/swap-layouts/
// BUILD.md). A small picture of the board, its rule in one or two lines, and Got it. Shown once a board (kept in
// og.pipswap.tips.v1, apart from the game save), never in Calm Swap. Esc or Got it closes it and the focus goes back to
// the board. A still picture: nothing moves, so reduced motion needs nothing more.
(function () {
  'use strict';
  var E = window.PipSwap, A = window.PSArt, BU = window.PSBossUI, N = E.N, KEY = 'og.pipswap.tips.v1';
  var TIPS = {
    spin: ['The Turntable', 'Every 3 moves the whole tin turns a quarter to the right. Rows become columns; new buttons still drop from the top.'],
    core: ['The Bobbin Core', 'The middle 3 \u00d7 3 turns after every move. The thread runs through it only while the stitch lies flat.'],
    tilt: ['The Tilt Table', 'Buttons fall the way the arrow points. Every few moves the arrow turns, and a thimble leaves by the edge that is down.'],
    seam: ['The Seesaw', 'The left half falls down and the right half falls up. Lines still cross the red seam.'],
    tape: ['The Tape Feed', 'The yellow tape slides one square right after every move. The shears cut what rides off the end.'],
    wrap: ['The Sleeve', 'The left edge joins the right. Swap and match round the edge; a needle can step off one side and in at the other.'],
    sheets: ['Dust Sheets', 'Sheets hide what is under them. A match next to a sheet, or a blast on it, lifts it.']
  };
  function seen() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function mark(k) { var o = seen(); o[k] = 1; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* full or blocked */ } }
  // the picture: 5 x 4 buttons and the board's own mark
  function picture(cv, k) {
    var s = 32, C = 5, R = 4, pad = 14, W = C * s + pad * 2, H = R * s + pad * 2, d = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    var g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = '#f6efe0'; g.fillRect(pad, pad, C * s, R * s);
    if (k === 'tape') { g.fillStyle = 'rgba(239,215,122,.9)'; g.fillRect(pad, pad + 2 * s + 2, C * s, s - 4); }
    if (k === 'seam') { g.fillStyle = 'rgba(36,84,138,.08)'; g.fillRect(pad + 3 * s, pad, 2 * s, R * s); }
    if (k === 'wrap') { g.fillStyle = 'rgba(60,40,20,.12)'; g.fillRect(pad, pad, s * 0.35, R * s); g.fillRect(pad + C * s - s * 0.35, pad, s * 0.35, R * s); }
    var ks = [0, 3, 1, 2, 4, 1, 2, 0, 3, 4, 2, 4, 0, 1, 3, 3, 1, 4, 2, 0];
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      var x = pad + c * s + s / 2, y = pad + r * s + s / 2;
      if (k === 'sheets' && (r * C + c) % 4 === 1) BU.art.sheet(g, x, y, s, 0); else A.button(g, ks[r * C + c], x, y, s, {});
    }
    var B = '#24548a', ch = BU.art.chev;
    g.save(); g.strokeStyle = B; g.lineWidth = 3; g.lineCap = 'round';
    if (k === 'spin') { g.beginPath(); g.arc(W / 2, H / 2, H / 2 - 3, -0.5, 0.6); g.stroke(); ch(g, W / 2 + (H / 2 - 3) * Math.cos(0.6), H / 2 + (H / 2 - 3) * Math.sin(0.6), 30, [Math.cos(0.6), -Math.sin(0.6)], B, 1); g.beginPath(); g.arc(W / 2, H / 2, H / 2 - 3, Math.PI - 0.5, Math.PI + 0.6); g.stroke(); }
    if (k === 'core') { g.strokeStyle = '#a0743c'; g.lineWidth = 4; g.strokeRect(pad + s - 1, pad + 0.5 * s - 1, 3 * s + 2, 3 * s + 2); }
    if (k === 'tilt') for (r = 0; r < R; r++) ch(g, pad - 6, pad + r * s + s / 2, 30, [0, -1], B, 0.9);
    if (k === 'seam') { g.strokeStyle = '#b3201e'; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(pad + 3 * s, pad - 6); g.lineTo(pad + 3 * s, pad + R * s + 6); g.stroke(); g.setLineDash([]); ch(g, pad + s, pad - 6, 30, [1, 0], B, 0.9); ch(g, pad + 4 * s, pad + R * s + 6, 30, [-1, 0], B, 0.9); }
    if (k === 'tape') { BU.art.shears(g, pad + C * s + 2, pad + 2.5 * s, s); for (c = 0; c < C; c++) ch(g, pad + c * s + s * 0.95, pad + 3 * s - 4, 22, [0, 1], B, 0.8); }
    if (k === 'wrap') { ch(g, pad - 6, pad + 1.5 * s, 30, [0, -1], '#b8860b', 1); ch(g, pad + C * s + 6, pad + 1.5 * s, 30, [0, 1], '#b8860b', 1); }
    g.restore();
  }
  var el = null, back = null;
  function close() {
    if (!el || !el.classList.contains('show')) return;
    el.classList.remove('show');
    var gr = document.getElementById('grid'), f = gr && gr.querySelector('.cell[tabindex="0"]');
    if (back && document.body.contains(back)) back.focus({ preventScroll: true }); else if (f) f.focus({ preventScroll: true });
  }
  function open(k) {
    el = document.getElementById('btip'); if (!el) return false;
    document.getElementById('bt-title').textContent = 'New board: ' + TIPS[k][0];
    document.getElementById('bt-text').textContent = TIPS[k][1];
    picture(document.getElementById('bt-cv'), k);
    back = document.activeElement;
    el.classList.add('show');
    document.getElementById('bt-ok').focus({ preventScroll: true });
    return true;
  }
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'bt-ok') close(); });
  document.addEventListener('keydown', function (e) {
    if (!el || !el.classList.contains('show')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'Tab') { e.preventDefault(); document.getElementById('bt-ok').focus(); }   // one button: the focus stays on it
  }, true);
  window.PSBoardsTip = {
    TIPS: TIPS,
    maybe: function (S) {
      var k = BU.kind(S);
      if (!k || S.calm || seen()[k]) return false;
      mark(k);
      return open(k);
    },
    open: open, close: close, picture: picture
  };
})();
