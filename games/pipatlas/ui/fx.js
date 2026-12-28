// Pip Atlas effects: new squares ink in one after another with a leaf spark, a coin flies to the coin chip, the season
// banner slides down and its total counts up, the host's card flips. Motion only; off with Effects or reduced motion.
(function (root) {
  'use strict';
  var U = root.AtlasUI, $ = U.$;
  function on() { return !(root.FX && !FX.on()); }
  function still() { return !on() || (root.FX && FX.reduced()); }
  function anim(el, frames, o) { if (!el || !el.animate) return null; try { return el.animate(frames, o); } catch (e) { return null; } }

  // Squares just drawn: each inks in, 70 ms apart.
  U.fxInk = function (idx) {
    if (still()) return;
    idx.forEach(function (i, n) {
      var g = document.querySelector('#mapbox [data-i="' + i + '"]');
      if (!g) return;
      g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
      anim(g, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.08)', offset: 0.7 }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, delay: n * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
    if (U.lastCoin) { coinFly(idx[0]); U.lastCoin = 0; }
  };
  function coinFly(i) {
    var from = document.querySelector('#mapbox [data-i="' + i + '"]'), to = $('coinchip');
    if (!from || !to) return;
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), c = document.createElement('span');
    c.className = 'coin flycoin'; c.style.left = a.left + a.width / 2 - 7 + 'px'; c.style.top = a.top + a.height / 2 - 7 + 'px';
    document.body.appendChild(c);
    var dx = b.left + 14 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    var an = anim(c, [{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 40) + 'px) scale(1.4)', offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1)' }], { duration: 650, delay: 200, easing: 'ease-in-out', fill: 'both' });
    var done = function () { c.remove(); if (root.FX) FX.pop(to, 0.2); };
    if (an) an.onfinish = done; else done();
  }
  U.fxMole = function (dug) {
    if (still()) return;
    dug.forEach(function (i, n) {
      var g = document.querySelector('#m-map [data-i="' + i + '"]');
      if (g) { g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center bottom'; anim(g, [{ transform: 'translateY(40%) scaleY(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 150 + n * 110, fill: 'backwards', easing: 'cubic-bezier(.3,1.6,.5,1)' }); }
    });
  };
  // The banner slides down; the total counts up (never past its value).
  U.fxSeason = function (total) {
    var b = $('s-banner'), s = $('s-sum');
    if (still()) return;
    anim(b, [{ transform: 'translateY(-30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
    if (!s || total <= 0) return;
    var t0 = 0, dur = 700;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      s.textContent = String(Math.round(total * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step); else s.textContent = String(total);
    }
    requestAnimationFrame(step);
  };
  U.fxSpin = function () {
    if (still()) return;
    var g = document.querySelector('#mapbox .ghost');
    if (g) { g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center'; anim(g, [{ transform: 'rotate(-25deg) scale(.92)' }, { transform: 'rotate(4deg)', offset: 0.7 }, { transform: 'none' }], { duration: 260 }); }
  };
  U.fxFlip = function (card) { if (root.FX && card) FX.flip(card); };
  U.fxFinal = function (won) { if (won && root.FX && FX.confetti) FX.confetti(); };
  U.fxStart = function () {};
})(typeof window !== 'undefined' ? window : globalThis);
