// Pip Picnic board zoom (v1.280.0): only when the picture's blocks show under 7 px (big boards on a short
// phone). Pinch or double-tap the board to zoom in (up to about 12 px a block), drag to look around, double-tap
// or the - button to go back. A + / - button sits on the board's top-left corner. It moves the canvas with a CSS
// transform, so the rules, the ants and the tray never know. A new level or a resize (the canvas gets a new size)
// sets the zoom back to 1. Reads PicnicUI.level() for the picture's size; draws nothing.
(function () {
  'use strict';
  var wrap = document.getElementById('wrap'), canvas = document.getElementById('board');
  if (!wrap || !canvas) return;
  var MIN_PX = 7, GOAL_PX = 12;
  var z = 1, tx = 0, ty = 0, max = 1, pts = {}, pinch = null, drag = null, lastTap = 0, suppressed = false;
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'pc-zoom'; btn.hidden = true;
  // In the page flow, below the board: never on top of the picture (the 320x568 finding).
  wrap.parentNode.insertBefore(btn, wrap.nextSibling);

  function cell() {
    var L = window.PicnicUI && PicnicUI.level(); if (!L) return 99;
    var r = wrap.getBoundingClientRect();
    return Math.min(r.width / (L.rows[0].length + 2), r.height / (L.rows.length + 3.3));
  }
  function clamp() {
    var W = wrap.clientWidth, H = wrap.clientHeight;
    z = Math.max(1, Math.min(max, z));
    tx = Math.min(0, Math.max(W - W * z, tx)); ty = Math.min(0, Math.max(H - H * z, ty));
  }
  function apply() {
    clamp();
    canvas.style.transformOrigin = '0 0';
    canvas.style.transform = z > 1 ? 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')' : '';
    btn.textContent = z > 1 ? '\u2212' : '+';
    btn.setAttribute('aria-label', z > 1 ? 'Zoom out' : 'Zoom in on the picture');
    wrap.classList.toggle('zoomed', z > 1);
  }
  // Zoom to s around the point (px, py) in the board's own pixels.
  function zoomAt(s, px, py) {
    var k = Math.max(1, Math.min(max, s)) / z;
    tx = px - (px - tx) * k; ty = py - (py - ty) * k; z *= k; apply();
  }
  function reset() {
    var c = cell();
    max = c < MIN_PX ? Math.max(1.5, GOAL_PX / c) : 1;
    btn.hidden = suppressed || max <= 1; z = 1; tx = ty = 0; apply();
    wrap.style.touchAction = max > 1 ? 'none' : '';
  }
  function local(e) { var r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (z > 1) { z = 1; tx = ty = 0; apply(); } else zoomAt(max, wrap.clientWidth / 2, wrap.clientHeight / 2);
  });
  canvas.addEventListener('pointerdown', function (e) {
    if (max <= 1) return;
    pts[e.pointerId] = local(e);
    var ids = Object.keys(pts);
    if (ids.length === 2) {
      var a = pts[ids[0]], b = pts[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; drag = null;
    } else if (ids.length === 1) {
      var now = Date.now(), p = pts[ids[0]];
      if (now - lastTap < 300) { if (z > 1) { z = 1; tx = ty = 0; apply(); } else zoomAt(max, p.x, p.y); lastTap = 0; }
      else lastTap = now;
      drag = { x: p.x, y: p.y, tx: tx, ty: ty };
    }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = local(e);
    var ids = Object.keys(pts);
    if (pinch && ids.length >= 2) {
      var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
      var s = pinch.z * d / pinch.d, k = s / z;
      tx = pinch.mx - (pinch.mx - tx) * k; ty = pinch.my - (pinch.my - ty) * k; z = s; apply();
    } else if (drag && z > 1) {
      var p = pts[ids[0]]; tx = drag.tx + p.x - drag.x; ty = drag.ty + p.y - drag.y; apply();
    }
  });
  function up(e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) pinch = null; if (!Object.keys(pts).length) drag = null; }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  // the canvas gets a new size on every level start and resize
  new MutationObserver(reset).observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] });
  window.PicnicZoom = { reset: reset, state: function () { return { z: z, max: max, on: !btn.hidden }; },
    // The win/stuck panel uses the space the zoom button would take, and must not be covered by it.
    panel: function (on) { suppressed = !!on; reset(); } };
  reset();
})();
