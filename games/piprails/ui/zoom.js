// Pip Rails UI, part 5b: the map's Zoom. One tap on the board's Zoom button zooms the board (not the page) in on the
// action: this line's open ends and the stops this card reaches (R.focusBox); it follows the line as it moves. Tap
// again for the whole map. Zoomed, a drag pans and a pinch zooms inside the board. Only the SVG viewBox changes, so a
// tap still finds its stop through getScreenCTM (U.moveAt). The pick is kept in the settings (U.set.zoom).
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, $ = U.$;
  var cur = null, anim = 0, user = null, key = '';   // the viewBox shown; a pan or pinch of the player's, and the action it was for
  // Review RAIL-1: zoomed, a ring (ui/mapview.js, r 0.42: 0.84 map units wide) is at least 44 px on screen, so the
  // view is never wider than cap(); a board whose rings are 44 px already (a tablet) offers no Zoom.
  var RING = 0.84, MIN_PX = 44;
  function cap(r) { return r.width * RING / (MIN_PX + 1); }   // (1 px spare: never 43.99)
  function capH(r) { return r.height * RING / (MIN_PX + 1); }
  // the action's box, no wider than the cap: when it is wider, the view centres on the open end with the most moves
  // and the nearest stop it reaches (a pan shows the rest)
  function capBox(v, S, r) {
    // the board draws the box at the scale of its tighter side (preserveAspectRatio meet)
    if (Math.min(r.width / v[2], r.height / v[3]) * RING >= MIN_PX + 1 - 1e-6) return v;
    var F = full(), w = cap(r), h = w * r.height / Math.max(1, r.width), ms = R.moves(S), best = null, n = -1;
    R.ends(S).forEach(function (id) { var k = ms.filter(function (m) { return m.from === id; }).length; if (k > n) { n = k; best = id; } });
    // that end and the nearest stop it reaches (two stops a link apart always fit the capped view)
    var near = null, nd = 1e9;
    ms.forEach(function (m) { if (m.from !== best) return; var a = R.MAP.stops[best], b = R.MAP.stops[m.to], d = Math.hypot(a.x - b.x, a.y - b.y); if (d < nd) { nd = d; near = m.to; } });
    var pts = best ? [best].concat(near ? [near] : []) : [];
    var cx = v[0] + v[2] / 2, cy = v[1] + v[3] / 2;
    if (pts.length) {
      var xs = pts.map(function (id) { return R.MAP.stops[id].x; }), ys = pts.map(function (id) { return R.MAP.stops[id].y; });
      cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2; cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    }
    var x = Math.min(F[0] + F[2] - w, Math.max(F[0], cx - w / 2)), y = h >= F[3] ? F[1] + (F[3] - h) / 2 : Math.min(F[1] + F[3] - h, Math.max(F[1], cy - h / 2));
    return [x, y, w, h];
  }
  function full() { return U.viewBox(); }
  function setVB(svg, v) { cur = v.slice(); svg.setAttribute('viewBox', v.map(function (n) { return Math.round(n * 1000) / 1000; }).join(' ')); }
  function smooth() { return window.FX && FX.on() && !FX.reduced(); }
  // Ease from the box shown to box t (about 260 ms), or jump there (Effects off, reduced motion).
  function go(svg, t) {
    cancelAnimationFrame(anim);
    var a = cur;
    if (!a || !smooth() || a.every(function (n, i) { return Math.abs(n - t[i]) < 0.01; })) { setVB(svg, t); return; }
    var t0 = performance.now();
    setVB(svg, a);
    (function step(now) {
      var k = Math.min(1, (now - t0) / 260), e = 1 - Math.pow(1 - k, 3);
      setVB(svg, a.map(function (n, i) { return n + (t[i] - n) * e; }));
      if (k < 1) anim = requestAnimationFrame(step);
    })(t0);
  }
  function actionKey(S) { return S.round + ':' + R.ends(S).join(',') + '|' + R.moves(S).map(function (m) { return m.to; }).join(','); }

  // After every draw of the play map: size the board and set its view.
  U.zoomApply = function () {
    var svg = $('map'), box = $('mapbox'), btn = $('p-zoom'), S = U.G && U.G.sheet;
    if (!S) return;
    box.classList.remove('zoomed');
    svg.style.height = '';
    U.fitMap();
    var big = svg.getBoundingClientRect().width / full()[2] * RING >= MIN_PX;   // rings already 44 px: no Zoom
    var on = !!U.set.zoom && S.phase === 'play' && !big;
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Show the whole map' : 'Zoom in on your moves');
    btn.hidden = S.phase !== 'play' || big;
    if (!on) { user = null; go(svg, full()); return; }
    // a tall map held upright: the zoomed board takes the whole width, at the height the whole map had
    if (box.classList.contains('tall') && innerWidth <= innerHeight) {
      var h = svg.getBoundingClientRect().height;
      box.style.maxWidth = 'none';
      svg.style.height = Math.round(h) + 'px';
    }
    box.classList.add('zoomed');
    var r = svg.getBoundingClientRect(), k = actionKey(S);
    if (k !== key) { key = k; user = null; }   // the action moved: follow it
    go(svg, user || capBox(R.focusBox(S, r.width / Math.max(1, r.height)), S, r));
  };
  U.toggleZoom = function () {
    U.set.zoom = !U.set.zoom; user = null;
    U.saveSet();
    U.zoomApply();
    U.say(U.set.zoom ? 'Zoomed in on your moves' : 'Whole map');
  };

  // Drag to pan and pinch to zoom an SVG map by its viewBox (the board, and the map preview, ui/preview.js).
  // o: on() (gestures live?), get() (the viewBox shown), set(v) (show v), full() (the whole map's box);
  // o.wheel: a mouse wheel zooms too; o.maxW(), o.maxH(): the widest and tallest view a pinch may open (the board: rings stay 44 px). A drag is not a tap: the click after it is dropped.
  U.panZoom = function (svg, o) {
    var pts = {}, start = null, dragged = false;
    function clampVB(v) {
      var F = o.full(), c = o.get(), w = Math.min(F[2], o.maxW ? o.maxW() : F[2], Math.max(2.5, v[2])), h = w * c[3] / c[2];
      if (h > F[3]) { h = F[3]; w = h * c[2] / c[3]; }
      if (o.maxH && h > o.maxH()) { h = o.maxH(); w = h * c[2] / c[3]; }
      var x = w >= F[2] ? F[0] + (F[2] - w) / 2 : Math.min(F[0] + F[2] - w, Math.max(F[0], v[0]));
      var y = h >= F[3] ? F[1] + (F[3] - h) / 2 : Math.min(F[1] + F[3] - h, Math.max(F[1], v[1]));
      return [x, y, w, h];
    }
    function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
    function snapStart() {
      var p = list(), c = p.length > 1 ? [(p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2] : [p[0].x, p[0].y];
      start = { vb: o.get().slice(), c: c, d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
    }
    svg.addEventListener('pointerdown', function (e) {
      if (!o.on() || !o.get()) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      dragged = false;
      snapStart();
    });
    svg.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !start) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var p = list(), r = svg.getBoundingClientRect(), u = start.vb[2] / r.width;
      var c = p.length > 1 ? [(p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2] : [p[0].x, p[0].y];
      if (!dragged && Math.hypot(c[0] - start.c[0], c[1] - start.c[1]) < 8 && p.length < 2) return;
      dragged = true;
      var s = p.length > 1 && start.d > 0 ? start.d / Math.max(10, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)) : 1;
      // the grid point under the start centre stays under the fingers
      var gx = start.vb[0] + (start.c[0] - r.left) * u, gy = start.vb[1] + (start.c[1] - r.top) * u, w = start.vb[2] * s, h = start.vb[3] * s;
      o.set(clampVB([gx - (c[0] - r.left) * u * s, gy - (c[1] - r.top) * u * s, w, h]));
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId];
      if (list().length) snapStart(); else start = null;
    }
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    // the click after a drag or pinch is not a tap on a stop
    svg.addEventListener('click', function (e) { if (dragged) { dragged = false; e.stopImmediatePropagation(); } }, true);
    if (o.wheel) svg.addEventListener('wheel', function (e) {
      if (!o.on() || !o.get()) return;
      e.preventDefault();
      var v = o.get(), r = svg.getBoundingClientRect(), u = v[2] / r.width, s = e.deltaY > 0 ? 1.2 : 1 / 1.2;
      var gx = v[0] + (e.clientX - r.left) * u, gy = v[1] + (e.clientY - r.top) * u;
      o.set(clampVB([gx - (gx - v[0]) * s, gy - (gy - v[1]) * s, v[2] * s, v[3] * s]));
    }, { passive: false });
    return { zoom: function (s) { var v = o.get(), cx = v[0] + v[2] / 2, cy = v[1] + v[3] / 2; o.set(clampVB([cx - v[2] * s / 2, cy - v[3] * s / 2, v[2] * s, v[3] * s])); } };
  };
  U.wireZoom = function () {
    var svg = $('map');
    $('p-zoom').addEventListener('click', function (e) { e.stopPropagation(); U.toggleZoom(); });
    U.panZoom(svg, { on: function () { return $('mapbox').classList.contains('zoomed'); }, get: function () { return cur; }, full: full,
      maxW: function () { return cap(svg.getBoundingClientRect()); }, maxH: function () { return capH(svg.getBoundingClientRect()); },
      set: function (v) { cancelAnimationFrame(anim); setVB(svg, v); user = v; } });
  };
})(typeof window !== 'undefined' ? window : globalThis);
