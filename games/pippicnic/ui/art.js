// Pip Picnic drawings: the cloth, the picture, ants and nests. Draws only; reads no rules.
(function (root) {
  'use strict';
  var A = {};

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  A.rr = rr;

  // Stable noise 0..1 for a number (no flicker, no Math.random per frame).
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  A.rnd = rnd;

  // Lay out a w x h picture in a W x H canvas: a 1-cell cloth rim on every side, a napkin under the picture.
  A.layout = function (W, H, w, h) {
    var cell = Math.floor(Math.min(W / (w + 2), H / (h + 2)));
    var bw = cell * w, bh = cell * h;
    return { cell: cell, x: Math.round((W - bw) / 2), y: Math.round((H - bh) / 2), w: w, h: h, W: W, H: H };
  };
  // The centre of rim cell r ((w+2) x (h+2) grid) on the canvas.
  A.rimXY = function (v, r) {
    var RW = v.w + 2, X = r % RW, Y = (r - X) / RW;
    return { x: v.x + (X - 1 + 0.5) * v.cell, y: v.y + (Y - 1 + 0.5) * v.cell };
  };

  // Gingham cloth over the whole canvas, with a few crumbs, a leaf and a folded napkin corner.
  A.cloth = function (g, W, H) {
    g.fillStyle = '#fff8f1'; g.fillRect(-4, -4, W + 8, H + 8);
    var s = 22;
    g.fillStyle = 'rgba(226, 92, 86, 0.16)';
    for (var x = 0; x < W + s; x += s * 2) g.fillRect(x, -4, s, H + 8);
    for (var y = 0; y < H + s; y += s * 2) g.fillRect(-4, y, W + 8, s);
    g.fillStyle = 'rgba(226, 92, 86, 0.12)';
    for (x = 0; x < W + s; x += s * 2) for (y = 0; y < H + s; y += s * 2) g.fillRect(x, y, s, s);
    // napkin corner, top right
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(W, 0); g.lineTo(W - 46, 0); g.lineTo(W, 46); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(90, 60, 40, 0.18)'; g.lineWidth = 1; g.stroke();
    // a leaf, bottom left
    g.save(); g.translate(18, H - 16); g.rotate(-0.6);
    g.fillStyle = '#7fb26a'; g.beginPath(); g.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#4f8a3f'; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); g.restore();
    // crumbs
    for (var i = 0; i < 9; i++) {
      g.fillStyle = i % 3 ? '#e3c08d' : '#d49b5a';
      g.beginPath(); g.arc(rnd(i) * W, rnd(i + 40) * H, 1.4 + rnd(i + 80) * 1.4, 0, Math.PI * 2); g.fill();
    }
  };

  // The napkin the picture sits on.
  A.napkin = function (g, v) {
    var pad = Math.max(4, v.cell * 0.35), x = v.x - pad, y = v.y - pad, w = v.cell * v.w + pad * 2, h = v.cell * v.h + pad * 2;
    g.fillStyle = 'rgba(90, 50, 30, 0.10)'; rr(g, x + 2, y + 4, w, h, 10); g.fill();
    g.fillStyle = '#fffdf8'; rr(g, x, y, w, h, 10); g.fill();
    g.setLineDash([4, 4]); g.strokeStyle = 'rgba(200, 120, 100, 0.45)'; g.lineWidth = 1.2;
    rr(g, x + 4, y + 4, w - 8, h - 8, 7); g.stroke(); g.setLineDash([]);
  };

  // One food pixel. k: 1 whole, < 1 being eaten (shrinks with a bite out of it).
  A.pixel = function (g, v, i, col, k, mark) {
    var c = v.cell, X = i % v.w, Y = (i - X) / v.w, x = v.x + X * c, y = v.y + Y * c, gap = c > 20 ? 1.5 : 1;
    if (k <= 0) return;
    var s = (c - gap) * (0.35 + 0.65 * k), o = (c - s) / 2;
    g.fillStyle = col; rr(g, x + o, y + o, s, s, s * 0.2); g.fill();
    g.strokeStyle = 'rgba(70, 40, 25, 0.28)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255, 255, 255, 0.28)'; rr(g, x + o + s * 0.12, y + o + s * 0.1, s * 0.5, s * 0.18, s * 0.08); g.fill();
    g.fillStyle = 'rgba(0, 0, 0, 0.10)'; g.fillRect(x + o + s * 0.1, y + o + s * 0.82, s * 0.8, s * 0.1);
    if (k < 1) { // a bite: a cloth-coloured notch on one corner
      g.fillStyle = '#fffdf8'; g.beginPath(); g.arc(x + o + s, y + o, s * (1 - k) * 0.9, 0, Math.PI * 2); g.fill();
    }
    if (mark) { // a stranded crumb: a small red ring
      g.strokeStyle = '#c0392b'; g.lineWidth = 2; rr(g, x + 1, y + 1, c - 2, c - 2, c * 0.25); g.stroke();
    }
  };

  // The whole picture: cells[i] is a letter or ''; pal letter -> colour; show(i) -> 0..1 (default 1).
  A.picture = function (g, v, cells, pal, show, marks) {
    for (var i = 0; i < cells.length; i++) {
      var ch = cells[i]; if (!ch) continue;
      A.pixel(g, v, i, pal[ch][0], show ? show(i) : 1, marks && marks[i]);
    }
  };

  // An ant at x, y facing ang (radians), size r (body length / 2), legs moving with step.
  A.ant = function (g, x, y, ang, r, step, carry) {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.strokeStyle = '#3b2a20'; g.lineWidth = Math.max(1, r * 0.14); g.lineCap = 'round';
    var sw = Math.sin(step) * r * 0.25;
    for (var l = -1; l <= 1; l++) {
      var lx = l * r * 0.35, a = (l === 0 ? sw : -sw);
      g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx + a, -r * 0.7); g.stroke();
      g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx - a, r * 0.7); g.stroke();
    }
    g.beginPath(); g.moveTo(r * 0.8, 0); g.lineTo(r * 1.25, -r * 0.35); g.moveTo(r * 0.8, 0); g.lineTo(r * 1.25, r * 0.35); g.stroke();
    g.fillStyle = '#3b2a20';
    g.beginPath(); g.ellipse(-r * 0.55, 0, r * 0.45, r * 0.34, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(0, 0, r * 0.25, r * 0.2, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(r * 0.55, 0, r * 0.28, r * 0.26, 0, 0, Math.PI * 2); g.fill();
    if (carry) { g.fillStyle = carry; g.fillRect(-r * 0.75, -r * 0.2, r * 0.4, r * 0.4); }
    g.restore();
  };

  // A nest button picture: a little hill in the colour with an opening. SVG markup.
  A.nestSVG = function (col) {
    return '<svg viewBox="0 0 40 30" aria-hidden="true"><ellipse cx="20" cy="26" rx="18" ry="4" fill="rgba(80,50,30,.18)"/>' +
      '<path d="M3 26 Q8 6 20 4 Q32 6 37 26 Z" fill="' + col + '" stroke="#5b3a26" stroke-width="1.6"/>' +
      '<path d="M10 16 Q14 13 17 15 M24 11 Q27 9 30 12" stroke="rgba(255,255,255,.55)" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="20" cy="24" rx="5" ry="3.4" fill="#3b2a20"/></svg>';
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.PicnicArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
