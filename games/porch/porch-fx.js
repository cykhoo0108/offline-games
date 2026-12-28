// Pip Porch effects: a card dealt and flipped, gold stars round a Wild, the level ring, the stamp thump. Motion only:
// reads no rules, changes no state. Off with the Effects switch (js/fx.js) and under reduced motion: then nothing
// moves and every screen is already complete. Mocks: offline-apps-design/new-ideas/porch/anim.html.
(function (root) {
  'use strict';
  var doc = root.document;
  function on() {
    var F = root.FX;
    if (F) return F.on() && !F.reduced();
    return !(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function anim(el, k, o) { return el && el.animate ? el.animate(k, o) : null; }
  var EASE_BACK = 'cubic-bezier(.3, 1.45, .5, 1)';

  // Dealt from below with one small overshoot, then a 2D flip (squash, the back swaps for the face, open).
  function deal(els, backHtml) {
    if (!on()) return;
    els.forEach(function (el) {
      if (!el || !el.animate) return;
      var bk = doc.createElement('div');
      bk.className = 'tcard cback fxback'; bk.setAttribute('aria-hidden', 'true');
      bk.innerHTML = '<span class="bk">' + backHtml + '</span>';
      el.appendChild(bk);
      anim(el, [{ transform: 'translateY(46px) scale(.62) rotate(-5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: EASE_BACK });
      root.setTimeout(function () {
        var a = anim(el, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.02)' }], { duration: 120, easing: 'ease-in' });
        var open = function () {
          if (bk.parentNode) bk.parentNode.removeChild(bk);
          anim(el, [{ transform: 'scaleX(.02)' }, { transform: 'scaleX(1)' }], { duration: 150, easing: 'ease-out' });
        };
        if (a && a.finished) a.finished.then(open, open); else open();
      }, 320);
      // Safety: the back never stays (a hidden tab can pause the timers).
      root.setTimeout(function () { if (bk.parentNode) bk.parentNode.removeChild(bk); }, 1200);
    });
  }

  // A Wild lands: it wobbles once and twelve lamp-gold stars pop from its edge (never over its words).
  function wild(el) {
    if (!on() || !el) return;
    root.setTimeout(function () {
      anim(el, [{ transform: 'rotate(0)' }, { transform: 'rotate(2.4deg)' }, { transform: 'rotate(-1.6deg)' }, { transform: 'rotate(.6deg)' }, { transform: 'rotate(0)' }], { duration: 520, easing: 'ease-out' });
      stars(el.getBoundingClientRect());
    }, 600);
  }
  function css(v) { return root.getComputedStyle(doc.documentElement).getPropertyValue(v).trim(); }
  function stars(r) {
    var cv = doc.createElement('canvas'), dpr = Math.min(2, root.devicePixelRatio || 1), W = root.innerWidth, H = root.innerHeight;
    cv.className = 'fx-canvas'; cv.setAttribute('aria-hidden', 'true');
    cv.width = W * dpr; cv.height = H * dpr;
    doc.body.appendChild(cv);
    var g = cv.getContext('2d'), gold = css('--pp-wild') || '#a86b00', ink = css('--fg') || '#111', t0 = 0, LIFE = 900;
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2, rx = r.width / 2, ry = r.height / 2;
    function star(x, y, s, spin) {
      g.save(); g.translate(x, y); g.rotate(spin);
      g.beginPath();
      for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2; g.quadraticCurveTo(0, 0, Math.cos(a) * s, Math.sin(a) * s); g.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 2) * s, Math.sin(a + Math.PI / 2) * s); }
      g.closePath(); g.fillStyle = gold; g.fill(); g.lineWidth = .8; g.strokeStyle = ink; g.globalAlpha *= .6; g.stroke();
      g.restore();
    }
    function frame(ts) {
      if (!t0) t0 = ts;
      var age = ts - t0, p = Math.min(1, age / LIFE), a = age < 70 ? age / 70 : 1 - (age - 70) / (LIFE - 70);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      g.globalAlpha = Math.max(0, a);
      for (var k = 0; k < 12; k++) {
        var ang = k / 12 * Math.PI * 2 + (k % 2) * 0.15, out = 6 + 26 * (1 - Math.pow(1 - p, 3)) + (k % 3) * 5;
        var ex = Math.cos(ang), ey = Math.sin(ang), m = 1 / Math.max(Math.abs(ex) / rx, Math.abs(ey) / ry);
        star(cx + ex * (m + out), cy + ey * (m + out), (8 - 3 * p) * (k % 2 ? 0.8 : 1.15), p * 2 + k);
      }
      if (p < 1) root.requestAnimationFrame(frame); else if (cv.parentNode) cv.parentNode.removeChild(cv);
    }
    root.requestAnimationFrame(frame);
  }

  // The level change: the big number drops in and its ring spreads like ink.
  function level(el) {
    if (!on() || !el) return;
    anim(el, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: EASE_BACK });
    anim(el, [{ boxShadow: '0 0 0 0 color-mix(in srgb, var(--lv) 40%, transparent)' }, { boxShadow: '0 0 0 34px color-mix(in srgb, var(--lv) 0%, transparent)' }, { boxShadow: '0 0 0 8px color-mix(in srgb, var(--lv) 12%, transparent)' }], { duration: 900, delay: 200, easing: 'ease-out' });
  }
  // The stamp: dropped and pressed, a tiny shake (like the Passport's new stamp).
  function stamp(el) {
    if (!on() || !el) return;
    anim(el, [{ transform: 'translateY(-18px) scale(1.35) rotate(-8deg)', opacity: 0 }, { transform: 'scale(.92) rotate(-8deg)', opacity: 1, offset: .45 },
      { transform: 'translateX(2px) scale(1.02) rotate(-8deg)', offset: .6 }, { transform: 'translateX(-2px) rotate(-8deg)', offset: .75 }, { transform: 'rotate(-8deg)' }], { duration: 600, easing: 'ease-out', delay: 150, fill: 'backwards' });
  }
  root.PorchFx = { on: on, deal: deal, wild: wild, level: level, stamp: stamp };
})(typeof window !== 'undefined' ? window : globalThis);
