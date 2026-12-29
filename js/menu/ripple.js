// Home menu effect (v1.259.0): the My games cards ripple in with a small spring, once a page load (js/menu/draw.js
// calls priv.ripple on the first Home draw). Plain WAAPI, no library: the spring is sampled once into CSS linear().
// Off under prefers-reduced-motion and with Effects off (og.fx.v1 on: false); the cards then just show.
// fill: 'backwards' only, so taps work at once and the end state is the plain card.
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.MenuParts;
  // A damped spring (a small overshoot, about 4%) as linear() points.
  var SPRING = (function () {
    var pts = [], x = 0, v = 0, k = 170, c = 15, dt = 1 / 240;
    for (var i = 0; i <= 100; i++) {
      pts.push(Math.round(x * 1000) / 1000);
      for (var j = 0; j < 2; j++) { v += (k * (1 - x) - c * v) * dt; x += v * dt; }
    }
    pts[pts.length - 1] = 1;
    return 'linear(' + pts.join(', ') + ')';
  })();
  function off() {
    try { if (root.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) { return true; }
    try { var s = JSON.parse(root.localStorage.getItem('og.fx.v1')); return !!(s && s.on === false); } catch (e) { return false; }
  }
  // Delay: grid distance from the top middle (2 across) x 55 ms, at most 330 ms. One column below 360 px.
  function ripple(cards) {
    cards = Array.prototype.slice.call(cards || []);
    if (!cards.length || !cards[0].animate || off()) return 0;
    var ease = root.CSS && root.CSS.supports && root.CSS.supports('animation-timing-function', SPRING) ? SPRING : 'cubic-bezier(.3, 1.5, .5, 1)';
    var two = cards.length > 1 && cards[1].offsetTop === cards[0].offsetTop;
    cards.forEach(function (el, i) {
      var col = two ? i % 2 : 0, row = two ? Math.floor(i / 2) : i;
      var d = Math.round(Math.min(330, Math.hypot(two ? col - 0.5 : 0, row) * 55));
      try {
        el.animate([{ transform: 'translateY(18px) scale(.86)' }, { transform: 'none' }], { duration: 600, delay: d, easing: ease, fill: 'backwards' });
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: d, fill: 'backwards' });
      } catch (e) { /* no motion */ }
    });
    return cards.length;
  }
  priv.ripple = ripple; priv.RIPPLE_EASE = SPRING;
})(typeof window !== 'undefined' ? window : globalThis);
