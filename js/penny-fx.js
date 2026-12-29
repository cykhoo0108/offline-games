// Penny spill (v1.260.0, offline-apps-design/new-ideas/fun-libs coins.js, plain part): a win that pays Pip Pennies
// spills coins from the middle of the screen; they bounce and settle, then fly one by one into a Penny counter, which
// counts up as each lands. One file for every game that pays Pennies: it hears the 'oglink' event js/stats.js sends
// after OGLink.note (d.coins: what this win paid), so no game calls it. The counter is Home's coin chip when it is on
// screen, else the Pennies row of the "You got" card (js/link-toast.js; its "You have N" counts up), else a small chip
// top right that comes for the spill and goes. Plain canvas, no library; the coin is drawn
// once to a small canvas and stamped. Reduced motion or the Effects switch off: the chip only, the new count at once.
// Never in the way: pointer-events none, aria-hidden canvas, the chip is a polite status line.
//   PennyFx.spill(n) plays one (tests); PennyFx.last: { n, from, to, calm, frames, worst }.
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc || !root.addEventListener) return;
  var TAU = Math.PI * 2, R = 9, MAXC = 12, mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var PENNY = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#d9a63a" stroke="#7a5a1c" stroke-width="1.6"/><circle cx="12" cy="12" r="7.6" fill="none" stroke="#7a5a1c" stroke-width="1" stroke-dasharray="1.4 1.8"/><circle cx="12" cy="12" r="2.6" fill="#3a2a10"/></svg>';
  var run = null, sprite = null, api;

  function calm() { return (mq && mq.matches) || (root.FX && FX.on && !FX.on()); }
  function total() {
    try { return root.OGLink && OGLink.read ? OGLink.read(root.localStorage).coins : null; } catch (e) { return null; }
  }
  // The coin, drawn once (2x for sharp edges), then stamped with drawImage.
  function coin() {
    if (sprite) return sprite;
    var c = doc.createElement('canvas'), s = (R + 2) * 2, g;
    c.width = c.height = s * 2; g = c.getContext('2d'); if (!g) return null;
    g.scale(2, 2); g.translate(s / 2, s / 2);
    g.fillStyle = '#d9a63a'; g.strokeStyle = '#7a5a1c'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.stroke();
    g.globalAlpha = 0.6; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, R * 0.62, 0, TAU); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = '#3a2a10'; g.beginPath(); g.arc(0, 0, 1.9, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, R * 0.78, -2.4, -1.5); g.stroke();
    return (sprite = c);
  }
  function stamp(g, x, y, a, k) {
    var c = coin(), s = (R + 2) * 2 * k;
    g.save(); g.translate(x, y); g.rotate(a); g.drawImage(c, -s / 2, -s / 2, s, s); g.restore();
  }

  // The "You got" card's Pennies row (js/link-toast.js, v1.257.0): its coin and its "You have N" line.
  function cardRow() {
    var card = doc.querySelector('.ln-toast.lt-card');
    if (!card || card.hidden) return null;
    var li = Array.prototype.filter.call(card.querySelectorAll('.lt-rows li'), function (x) { var b = x.querySelector('b'); return b && /^\+\d+ Pip Penn/.test(b.textContent); })[0];
    var sp = li && li.querySelector('.lt-t span');
    return li ? { el: li.querySelector('.rw-ic') || li, num: sp, pre: 'You have ', own: false, ic: li.querySelector('.rw-ic') || li } : null;
  }
  // The counter: Home's chip when it shows, the "You got" card's Pennies row, else our own small chip.
  function counter() {
    var home = doc.getElementById('ln-chip');
    if (home && !home.hidden && home.getClientRects().length) return { el: home, num: doc.getElementById('ln-coins'), own: false, ic: home.querySelector('.ln-coin') || home };
    var row = cardRow();
    if (row) return row;
    var el = doc.createElement('div');
    el.className = 'pfx-chip'; el.setAttribute('role', 'status');
    // Styles here, not in a sheet, so a game page needs only the script tag (CSSOM is allowed by the page CSP).
    el.style.cssText = 'position:fixed;z-index:1001;right:12px;top:calc(62px + env(safe-area-inset-top, 0px));display:flex;align-items:center;gap:5px;' +
      'height:36px;padding:0 12px 0 6px;box-sizing:border-box;border:1.5px solid var(--fg,#222);border-radius:99px;background:var(--card,#fff);color:var(--fg,#222);' +
      'font:700 1rem/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;box-shadow:0 2px 0 var(--fg,#222);pointer-events:none';
    el.innerHTML = '<span class="pfx-ic" style="display:inline-flex;width:24px;height:24px">' + PENNY + '</span><b aria-hidden="true"></b>' +
      '<span class="pfx-sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"></span>';
    doc.body.appendChild(el);
    if (!calm() && el.animate) el.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
    return { el: el, num: el.querySelector('b'), own: true, ic: el.querySelector('.pfx-ic'), sr: el.querySelector('.pfx-sr') };
  }
  function show(c, n) { if (c.num) c.num.textContent = (c.pre || '') + n; }
  function bump(c) { if (root.FX && FX.pop) FX.pop(c.el, 0.14); }
  function done(r) {
    if (run === r) run = null;
    if (r.cv) r.cv.remove();
    show(r.c, r.to);
    api.last = { sound: !!r.sound, n: r.n, from: r.from, to: r.to, calm: r.calm, frames: r.frames || 0, worst: Math.round((r.worst || 0) * 10) / 10 };
    if (!r.c.own) return;
    var el = r.c.el;
    setTimeout(function () {
      var a = el.animate ? el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }) : null;
      if (a) a.onfinish = function () { el.remove(); }; else el.remove();
    }, r.calm ? 2600 : 1100);
  }

  // Plain physics (coins.js): circles, gravity, a floor, walls, a push apart. Fixed 1/120 s steps, velocity in px a
  // 60 Hz frame.
  function step(r, ms) {
    r.acc += Math.min(ms, 50);
    var k = 0.5, G = 0.278, L = r.bodies;
    while (r.acc >= 8.33) {
      r.acc -= 8.33;
      L.forEach(function (b) {
        b.vy += G * k; b.x += b.vx * k; b.y += b.vy * k; b.a += b.va * k;
        if (b.y > r.floor - R) { b.y = r.floor - R; b.vy = -b.vy * 0.45; b.vx *= 0.86; b.va = b.vx / R; if (Math.abs(b.vy) < 0.4) b.vy = 0; }
        if (b.x < R) { b.x = R; b.vx = -b.vx * 0.5; } if (b.x > r.w - R) { b.x = r.w - R; b.vx = -b.vx * 0.5; }
      });
      for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) {
        var p = L[i], q = L[j], dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy, m = 2 * R;
        if (d2 > 0 && d2 < m * m) {
          var d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = (m - d) / 2, rv;
          p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
          rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
          if (rv < 0) { var J = -rv * 0.7; p.vx -= nx * J; p.vy -= ny * J; q.vx += nx * J; q.vy += ny * J; }
        }
      }
    }
  }

  // n Pennies were paid. now: the total after them (null: unknown, so the chip shows +n).
  function spill(n, now) {
    n = Math.floor(+n || 0);
    if (n <= 0 || !doc.body) return false;
    if (run) { run.to += n; run.left += n; return true; }   // a second payment while one plays: the same chip counts on
    var to = now == null ? total() : now, from = to == null ? 0 : Math.max(0, to - n);
    if (to == null) to = from + n;
    var c = counter(), r = { c: c, n: n, from: from, to: to, left: n, calm: !!calm() };
    run = r;
    if (r.calm || !coin()) { r.calm = true; show(c, to); if (c.sr) c.sr.textContent = '+' + n + ' Pip ' + (n === 1 ? 'Penny' : 'Pennies') + ', ' + to + ' in all.'; done(r); return true; }
    show(c, from);
    if (c.sr) c.sr.textContent = '+' + n + ' Pip ' + (n === 1 ? 'Penny' : 'Pennies') + ', ' + to + ' in all.';
    var w = doc.documentElement.clientWidth, h = root.innerHeight, dpr = Math.min(root.devicePixelRatio || 1, 2);
    var cv = doc.createElement('canvas');
    cv.className = 'pfx-cv'; cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.cssText = 'position:fixed;left:0;top:0;z-index:1002;pointer-events:none;width:' + w + 'px;height:' + h + 'px';
    doc.body.appendChild(cv);
    var g = cv.getContext('2d');
    r.cv = cv; r.w = w; r.floor = Math.min(h - 16, h * 0.42 + 120); r.acc = 0; r.bodies = []; r.fly = []; r.sent = 0; r.t = 0; r.frames = 0; r.worst = 0;
    var N = Math.min(n, MAXC), y0 = h * 0.42;
    for (var i = 0; i < N; i++) {
      var ang = -Math.PI / 2 + (N > 1 ? i / (N - 1) - 0.5 : 0) * 2.2;
      r.bodies.push({ x: w / 2 + (Math.random() - 0.5) * 10, y: y0, vx: Math.cos(ang) * (3 + Math.random() * 2.5), vy: Math.sin(ang) * (4 + Math.random() * 3), a: 0, va: (Math.random() - 0.5) * 0.3 });
    }
    r.N = N; r.shown = from;
    var last = 0;
    function target() { var b = c.ic.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }
    function frame(ts) {
      if (run !== r) return;
      var dt = last ? Math.min((ts - last) / 1000, 1 / 30) : 1 / 60;
      if (last && ts - last > r.worst) r.worst = ts - last;
      last = ts; r.frames++; r.t += dt;
      step(r, dt * 1000);
      // From 0.9 s, one coin a 60 ms leaves the floor for the counter.
      while (r.bodies.length && r.t > 0.9 + r.sent * 0.06) {
        var b = r.bodies.shift(), to2 = target(); r.sent++;
        r.fly.push({ x0: b.x, y0: b.y, a: b.a, tx: to2[0], ty: to2[1], t: 0 });
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      r.bodies.forEach(function (b) { stamp(g, b.x, b.y, b.a, 1); });
      r.fly = r.fly.filter(function (f) {
        f.t += dt / 0.42;
        if (f.t >= 1) {
          // Each coin adds its share; the last one lands the exact total.
          r.landed = (r.landed || 0) + 1;
          r.shown = r.landed >= r.N && !r.bodies.length ? r.to : Math.min(r.to, r.from + Math.round((r.to - r.from) * r.landed / r.N));
          show(c, r.shown); bump(c);
          if (r.landed === 1 && root.SFX) r.sound = SFX.play('coin');   // js/sfx.js: the coin sound as the first one lands
          return false;
        }
        var e = f.t * f.t, cx = (f.x0 + f.tx) / 2, cy = Math.min(f.y0, f.ty) - 40, u = 1 - e;
        stamp(g, u * u * f.x0 + 2 * u * e * cx + e * e * f.tx, u * u * f.y0 + 2 * u * e * cy + e * e * f.ty, f.a + e * 4, 1 - e * 0.35);
        return true;
      });
      if (!r.bodies.length && !r.fly.length) { done(r); return; }
      r.raf = root.requestAnimationFrame(frame);
    }
    r.raf = root.requestAnimationFrame(frame);
    return true;
  }

  root.addEventListener('oglink', function (e) {
    var d = e.detail || {};
    if (!(d.coins > 0)) return;
    var now = total();
    // The win panel first. A big-win card (js/bigwin.js, body.bw-on) goes first too: the spill waits for it (at most 5 s).
    var tries = 0;
    // Then the "You got" card (js/link-toast.js shows it 700 ms after, also after the big win): its Pennies row is the
    // counter. Without that card on the page (or it does not come in 1.5 s), our own chip.
    var card = 0;
    function go() {
      if (doc.body && doc.body.classList.contains('bw-on') && tries++ < 33) { setTimeout(go, 150); return; }
      if (root.OGLinkToast && !cardRow() && card++ < 10) { setTimeout(go, 150); return; }
      spill(d.coins, now);
    }
    setTimeout(go, 350);
  });
  // moving(): a spill would fly coins now (js/sfx.js then leaves the coin sound to the first landing).
  api = { spill: spill, busy: function () { return !!run; }, moving: function () { return !calm(); }, last: null };
  root.PennyFx = api;
})(typeof window !== 'undefined' ? window : globalThis);
