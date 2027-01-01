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
  // The app theme (js/theme.js) for canvas colours. The food colours stay fixed; cloth and ink follow the page.
  A.theme = function () {
    return typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  };
  A.ink = function () { return A.theme() === 'dark' ? '#f0e6d8' : '#2b1d14'; };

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

  // Big boards redraw every frame, so the still parts are drawn once into a layer (an offscreen canvas at the
  // screen's pixel scale) and copied: the cloth, the napkin, and the picture (only cells that changed are redrawn).
  function layer(g, W, H) {
    var k = g.getTransform ? g.getTransform().a : 1, c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (!c) return null;
    c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    var lg = c.getContext('2d'); lg.setTransform(k, 0, 0, k, 0, 0);
    return { c: c, g: lg, k: k, W: W, H: H };
  }
  function blit(g, L) { g.drawImage(L.c, 0, 0, L.W, L.H); }
  var still = { key: '', L: null };
  A.cloth = function (g, W, H) {
    var k = g.getTransform ? g.getTransform().a : 1, key = W + 'x' + H + '@' + k + '@' + A.theme();
    if (still.key !== key) { still.L = layer(g, W, H); still.key = key; still.nap = ''; if (still.L) clothRaw(still.L.g, W, H); }
    if (still.L) blit(g, still.L); else clothRaw(g, W, H);
  };
  // Gingham cloth over the whole canvas, with a few crumbs, a leaf and a folded napkin corner.
  function clothRaw(g, W, H) {
    var dark = A.theme() === 'dark';
    g.fillStyle = dark ? '#20201e' : '#fff8f1'; g.fillRect(-4, -4, W + 8, H + 8);
    var s = 22;
    g.fillStyle = dark ? 'rgba(226, 92, 86, 0.22)' : 'rgba(226, 92, 86, 0.16)';
    for (var x = 0; x < W + s; x += s * 2) g.fillRect(x, -4, s, H + 8);
    for (var y = 0; y < H + s; y += s * 2) g.fillRect(-4, y, W + 8, s);
    g.fillStyle = dark ? 'rgba(226, 92, 86, 0.16)' : 'rgba(226, 92, 86, 0.12)';
    for (x = 0; x < W + s; x += s * 2) for (y = 0; y < H + s; y += s * 2) g.fillRect(x, y, s, s);
    // napkin corner, top right
    g.fillStyle = dark ? '#30302c' : '#ffffff'; g.beginPath(); g.moveTo(W, 0); g.lineTo(W - 46, 0); g.lineTo(W, 46); g.closePath(); g.fill();
    g.strokeStyle = dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(90, 60, 40, 0.18)'; g.lineWidth = 1; g.stroke();
    // a leaf, bottom left
    g.save(); g.translate(18, H - 16); g.rotate(-0.6);
    g.fillStyle = '#7fb26a'; g.beginPath(); g.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#4f8a3f'; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); g.restore();
    // crumbs
    for (var i = 0; i < 9; i++) {
      g.fillStyle = i % 3 ? '#e3c08d' : '#d49b5a';
      g.beginPath(); g.arc(rnd(i) * W, rnd(i + 40) * H, 1.4 + rnd(i + 80) * 1.4, 0, Math.PI * 2); g.fill();
    }
  }

  // The napkin the picture sits on (drawn into the cloth layer once per layout).
  A.napkin = function (g, v) {
    var key = [v.x, v.y, v.cell, v.w, v.h].join(',');
    if (!still.L) return napkinRaw(g, v);
    if (still.nap !== key) {
      if (still.nap) clothRaw(still.L.g, still.L.W, still.L.H);
      napkinRaw(still.L.g, v); still.nap = key; blit(g, still.L);
    }
  };
  function napkinRaw(g, v) {
    var pad = Math.max(4, v.cell * 0.35), x = v.x - pad, y = v.y - pad, w = v.cell * v.w + pad * 2, h = v.cell * v.h + pad * 2;
    var dark = A.theme() === 'dark';
    g.fillStyle = dark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(90, 50, 30, 0.10)'; rr(g, x + 2, y + 4, w, h, 10); g.fill();
    g.fillStyle = dark ? '#262624' : '#fffdf8'; rr(g, x, y, w, h, 10); g.fill();
    g.setLineDash([4, 4]); g.strokeStyle = dark ? 'rgba(255, 220, 200, 0.28)' : 'rgba(200, 120, 100, 0.45)'; g.lineWidth = 1.2;
    rr(g, x + 4, y + 4, w - 8, h - 8, 7); g.stroke(); g.setLineDash([]);
  }

  // One food pixel. k: 1 whole, < 1 being eaten (shrinks with a bite out of it).
  A.pixel = function (g, v, i, col, k, mark, open) {
    var c = v.cell, X = i % v.w, Y = (i - X) / v.w, x = v.x + X * c, y = v.y + Y * c, gap = c > 20 ? 1.5 : 1;
    if (k <= 0) return;
    if (c < 11) { // small cells (big boards): a flat square, the open ring as a dark frame inside it
      var q = (c - 0.6) * (0.3 + 0.7 * k), u = (c - q) / 2;
      g.fillStyle = col; g.fillRect(x + u, y + u, q, q);
      if (k >= 1 && (open || mark)) {
        var lw = Math.max(1, c * 0.17); g.strokeStyle = mark ? '#c0392b' : '#2b1d14'; g.lineWidth = lw;
        g.strokeRect(x + 0.3 + lw / 2, y + 0.3 + lw / 2, c - 0.6 - lw, c - 0.6 - lw);
      }
      return;
    }
    var s = (c - gap) * (0.35 + 0.65 * k), o = (c - s) / 2;
    g.fillStyle = col; rr(g, x + o, y + o, s, s, s * 0.2); g.fill();
    g.strokeStyle = 'rgba(70, 40, 25, 0.28)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255, 255, 255, 0.28)'; rr(g, x + o + s * 0.12, y + o + s * 0.1, s * 0.5, s * 0.18, s * 0.08); g.fill();
    g.fillStyle = 'rgba(0, 0, 0, 0.10)'; g.fillRect(x + o + s * 0.1, y + o + s * 0.82, s * 0.8, s * 0.1);
    if (k < 1) { // a bite: a cloth-coloured notch on one corner
      g.save(); g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.arc(x + o + s, y + o, s * (1 - k) * 0.9, 0, Math.PI * 2); g.fill(); g.restore();
    }
    if (open && k >= 1) { // ants can reach it now: a dark ring with a light inner line (shows on every colour)
      g.strokeStyle = A.ink(); g.lineWidth = 2.4; rr(g, x + 1.3, y + 1.3, c - 2.6, c - 2.6, c * 0.24); g.stroke();
      g.strokeStyle = A.theme() === 'dark' ? '#2b1d14' : '#fff6c9'; g.lineWidth = 1; rr(g, x + 1.3, y + 1.3, c - 2.6, c - 2.6, c * 0.24); g.stroke();
    }
    if (mark) { // a walled-in block of a waiting tile, when stuck: a red ring
      g.strokeStyle = '#c0392b'; g.lineWidth = 2; rr(g, x + 1, y + 1, c - 2, c - 2, c * 0.25); g.stroke();
    }
  };

  // The whole picture: cells[i] is a letter or ''; pal letter -> colour; show(i) -> 0..1 (default 1);
  // marks / open: { index: true }.
  // Drawn into a layer kept on v: each frame only cells whose look changed are cleared and drawn again.
  A.picture = function (g, v, cells, pal, show, marks, open) {
    var L = v.pic;
    if (!L || L.pal !== pal || L.n !== cells.length) {
      L = layer(g, v.W, v.H);
      if (!L) { for (var j = 0; j < cells.length; j++) if (cells[j]) A.pixel(g, v, j, pal[cells[j]][0], show ? show(j) : 1, marks && marks[j], open && open[j]); return; }
      L.pal = pal; L.n = cells.length; L.was = []; v.pic = L;
    }
    var lg = L.g, c = v.cell;
    for (var i = 0; i < cells.length; i++) {
      var ch = cells[i], k = ch ? (show ? show(i) : 1) : 0;
      if (k > 0 && k < 1) k = Math.round(k * 20) / 20;
      var look = ch ? ch + k + (marks && marks[i] ? 'm' : '') + (open && open[i] ? 'o' : '') : '';
      if (L.was[i] === look) continue;
      L.was[i] = look;
      var X = i % v.w, Y = (i - X) / v.w, x = v.x + X * c, y = v.y + Y * c;
      lg.clearRect(x, y, c, c);
      if (!ch || k <= 0) continue;
      lg.save(); lg.beginPath(); lg.rect(x, y, c, c); lg.clip();
      A.pixel(lg, v, i, pal[ch][0], k, marks && marks[i], open && open[i]);
      lg.restore();
    }
    blit(g, L);
  };

  // An ant at x, y facing ang (radians), size r (body length / 2), legs moving with step. body is its tile's colour
  // (with a contrasting ink outline); carry is the pixel colour held in its jaws on the way home.
  A.carrySize = function (r) { return Math.max(6, r * 1.05); };
  A.ant = function (g, x, y, ang, r, step, carry, body) {
    g.save(); g.translate(x, y); g.rotate(ang);
    var ink = A.ink(), skin = body || ink;
    g.strokeStyle = ink; g.lineWidth = Math.max(1, r * 0.14); g.lineCap = 'round';
    var sw = Math.sin(step) * r * 0.25;
    for (var l = -1; l <= 1; l++) {
      var lx = l * r * 0.35, a = (l === 0 ? sw : -sw);
      g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx + a, -r * 0.7); g.stroke();
      g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx - a, r * 0.7); g.stroke();
    }
    g.beginPath(); g.moveTo(r * 0.8, 0); g.lineTo(r * 1.25, -r * 0.35); g.moveTo(r * 0.8, 0); g.lineTo(r * 1.25, r * 0.35); g.stroke();
    g.fillStyle = skin; g.strokeStyle = ink; g.lineWidth = Math.max(1, r * 0.12);
    g.beginPath(); g.ellipse(-r * 0.55, 0, r * 0.45, r * 0.34, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 0, r * 0.25, r * 0.2, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(r * 0.55, 0, r * 0.28, r * 0.26, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    if (carry) {                     // the food at the jaws, big enough to see: at least 6 px, with a dark edge
      var cs = A.carrySize(r), cx = r * 0.9, cy = -cs / 2;
      g.fillStyle = carry; g.fillRect(cx, cy, cs, cs);
      g.strokeStyle = ink; g.lineWidth = Math.max(1, r * 0.12); g.strokeRect(cx, cy, cs, cs);
    }
    g.restore();
  };

  // Pre-drawn ants for the swarm: two leg poses side by side, made once per size and pixel scale.
  var sprites = {};
  A.antSprite = function (r, k, body) {
    if (typeof document === 'undefined') return null;
    var key = r.toFixed(2) + '@' + k + '@' + A.theme() + '@' + (body || 'ink'); if (sprites[key]) return sprites[key];
    var S = Math.ceil(r * 2.8), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.ceil(S * 2 * k); c.height = Math.ceil(S * k);
    g.setTransform(k, 0, 0, k, 0, 0);
    A.ant(g, S / 2, S / 2, 0, r, 0, null, body); A.ant(g, S * 1.5, S / 2, 0, r, Math.PI, null, body);
    sprites[key] = { c: c, S: S, k: k };
    return sprites[key];
  };
  // Stamp sprite frame f at x, y facing ang; m: the canvas's base transform. carry: a pixel colour.
  A.stamp = function (g, sp, m, x, y, ang, f, carry, r) {
    var co = Math.cos(ang), si = Math.sin(ang), S = sp.S;
    g.setTransform(m.a * co, m.a * si, -m.a * si, m.a * co, m.a * x + m.e, m.a * y + m.f);
    g.drawImage(sp.c, f * S * sp.k, 0, S * sp.k, S * sp.k, -S / 2, -S / 2, S, S);
    if (carry) {
      var cs = A.carrySize(r), cx = r * 0.9, cy = -cs / 2;
      g.fillStyle = carry; g.fillRect(cx, cy, cs, cs);
      g.strokeStyle = A.ink(); g.lineWidth = Math.max(1, r * 0.12); g.strokeRect(cx, cy, cs, cs);
    }
  };

  // A small ant for tile faces (SVG markup).
  A.antSVG = '<svg viewBox="0 0 24 16" aria-hidden="true"><g stroke="#3b2a20" stroke-width="1.4" stroke-linecap="round" fill="none">' +
    '<path d="M8 8 L5 3 M8 8 L5 13 M12 8 L12 3 M12 8 L12 13 M15 8 L18 3 M15 8 L18 13 M20 7 L23 4 M20 9 L23 12"/></g>' +
    '<g fill="#3b2a20"><ellipse cx="6" cy="8" rx="4" ry="3"/><ellipse cx="12" cy="8" rx="2.2" ry="1.8"/><ellipse cx="18" cy="8" rx="2.6" ry="2.4"/></g></svg>';

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.PicnicArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
