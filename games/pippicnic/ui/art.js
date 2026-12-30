// Pip Picnic drawings: the cloth, the picture, the ant hill, ants and the tile face. Draws only; reads no rules.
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

  // Lay out a w x h picture in a W x H canvas: a 1-cell cloth rim on every side and room under it for the ant hill.
  A.HILL = 1.3; // the hill's room, in cells
  A.layout = function (W, H, w, h) {
    var cell = Math.floor(Math.min(W / (w + 2), H / (h + 2 + A.HILL)));
    var bw = cell * w, bh = cell * h, hill = Math.round(cell * A.HILL), top = Math.round((H - bh - 2 * cell - hill) / 2) + cell;
    return { cell: cell, x: Math.round((W - bw) / 2), y: top, w: w, h: h, W: W, H: H, hill: hill,
      hx: W / 2, hy: top + bh + cell + hill * 0.45 };
  };
  // The centre of rim cell r ((w+2) x (h+2) grid) on the canvas.
  A.rimXY = function (v, r) {
    var RW = v.w + 2, X = r % RW, Y = (r - X) / RW;
    return { x: v.x + (X - 1 + 0.5) * v.cell, y: v.y + (Y - 1 + 0.5) * v.cell };
  };
  A.cellXY = function (v, i) { var X = i % v.w, Y = (i - X) / v.w; return { x: v.x + (X + 0.5) * v.cell, y: v.y + (Y + 0.5) * v.cell }; };

  // The ant hill under the picture: every ant comes from here.
  A.hill = function (g, v) {
    var r = Math.max(8, v.hill * 0.9), x = v.hx, y = v.hy + r * 0.35;
    g.fillStyle = 'rgba(80, 50, 30, 0.16)'; g.beginPath(); g.ellipse(x, y + 2, r * 1.25, r * 0.28, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c99a63'; g.strokeStyle = '#5b3a26'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x - r * 1.2, y); g.quadraticCurveTo(x - r * 0.5, y - r * 0.95, x, y - r * 0.95);
    g.quadraticCurveTo(x + r * 0.5, y - r * 0.95, x + r * 1.2, y); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255, 255, 255, 0.4)'; g.beginPath(); g.ellipse(x - r * 0.45, y - r * 0.55, r * 0.22, r * 0.08, -0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3b2a20'; g.beginPath(); g.ellipse(x, y - r * 0.12, r * 0.3, r * 0.2, 0, 0, Math.PI * 2); g.fill();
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
  A.pixel = function (g, v, i, col, k, mark, open) {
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
    if (open && k >= 1) { // ants can reach it now: a dark ring with a light inner line (shows on every colour)
      g.strokeStyle = '#2b1d14'; g.lineWidth = 2.4; rr(g, x + 1.3, y + 1.3, c - 2.6, c - 2.6, c * 0.24); g.stroke();
      g.strokeStyle = '#fff6c9'; g.lineWidth = 1; rr(g, x + 1.3, y + 1.3, c - 2.6, c - 2.6, c * 0.24); g.stroke();
    }
    if (mark) { // a walled-in block of a waiting tile, when stuck: a red ring
      g.strokeStyle = '#c0392b'; g.lineWidth = 2; rr(g, x + 1, y + 1, c - 2, c - 2, c * 0.25); g.stroke();
    }
  };

  // The whole picture: cells[i] is a letter or ''; pal letter -> colour; show(i) -> 0..1 (default 1);
  // marks / open: { index: true }.
  A.picture = function (g, v, cells, pal, show, marks, open) {
    for (var i = 0; i < cells.length; i++) {
      var ch = cells[i]; if (!ch) continue;
      A.pixel(g, v, i, pal[ch][0], show ? show(i) : 1, marks && marks[i], open && open[i]);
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

  // A small ant for tile faces (SVG markup).
  A.antSVG = '<svg viewBox="0 0 24 16" aria-hidden="true"><g stroke="#3b2a20" stroke-width="1.4" stroke-linecap="round" fill="none">' +
    '<path d="M8 8 L5 3 M8 8 L5 13 M12 8 L12 3 M12 8 L12 13 M15 8 L18 3 M15 8 L18 13 M20 7 L23 4 M20 9 L23 12"/></g>' +
    '<g fill="#3b2a20"><ellipse cx="6" cy="8" rx="4" ry="3"/><ellipse cx="12" cy="8" rx="2.2" ry="1.8"/><ellipse cx="18" cy="8" rx="2.6" ry="2.4"/></g></svg>';

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.PicnicArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
