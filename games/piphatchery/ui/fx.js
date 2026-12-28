// Pip Hatchery effects (window.HatchFx): dice tumble in, a picked die pops, an egg wobbles and a beast pops out,
// new map squares ink in, the tour trace draws step by step, a coin or Cheer pops on the strip, danger shakes the
// strip pair, a Mishap jolts the map, confetti on a solo win. Motion only; off with Effects or reduced motion.
(function (root) {
  'use strict';
  var U = root.HatchUI, $ = U.$;
  function on() { return !(root.FX && !FX.on()); }
  function still() { return !on() || (root.FX && FX.reduced()); }
  function anim(el, frames, o) { if (!el || !el.animate) return null; try { return el.animate(frames, o); } catch (e) { return null; } }
  var EASE = 'cubic-bezier(.16,1,.3,1)', BOUNCE = 'cubic-bezier(.3,1.6,.5,1)';
  // After the next render (the DOM is redrawn by U.go), run fn.
  function later(fn) { if (!still()) setTimeout(fn, 0); }
  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  var F = root.HatchFx = {
    roll: function () {
      later(function () {
        all('.pool .dbtn').forEach(function (b, i) {
          anim(b, [{ transform: 'translateY(-26px) rotate(-30deg) scale(.7)', opacity: 0 }, { transform: 'translateY(3px) rotate(6deg) scale(1.04)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }],
            { duration: 420, delay: i * 60, easing: BOUNCE, fill: 'backwards' });
        });
      });
    },
    pick: function () { later(function () { var b = all('.pool .dbtn[disabled]').pop(); if (b) anim(b, [{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 260, easing: EASE }); }); },
    gain: function () { later(function () { var c = $('strip'); if (c) all('#strip .chip').forEach(function (x, i) { anim(x, [{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 300, delay: i * 50, easing: BOUNCE }); }); }); },
    job: function (job) {
      later(function () {
        var b = document.querySelector('.job.did[data-job="' + job + '"]');
        if (b) anim(b, [{ transform: 'translateY(-6px) scale(1.08)' }, { transform: 'none' }], { duration: 320, easing: BOUNCE });
        if (b && root.FX && FX.burst) FX.burst(b, 10, 0.7);
      });
    },
    hatch: function (kind) {
      later(function () {
        var art = document.querySelector('[data-hatch="' + kind + '"]');
        var row = art && art.closest('.bcard'), pic = row && row.querySelector('.bart');
        if (pic) anim(pic, [{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(10deg)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 560, easing: 'ease-in-out' });
        if (pic && root.FX && FX.burst) setTimeout(function () { FX.burst(pic, 14, 0.8); }, 380);
      });
    },
    ink: function () {
      later(function () {
        all('#pn-park .cell.bld, #pn-park .cell.path').slice(-6).forEach(function (c, i) {
          anim(c, [{ transform: 'scale(.5)', opacity: 0.3 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 280, delay: i * 40, easing: EASE });
        });
      });
    },
    tour: function () {
      later(function () {
        var s = U.me(), t = s && s.lastTour;
        if (!t) return;
        t.route.forEach(function (n, i) {
          var el = n[0] === 'e' ? document.querySelector('#pn-park [data-exit="' + n.slice(1) + '"]') : n[0] === 'p' ? document.querySelector('#pn-park [data-cell="' + n.slice(1) + '"]') : null;
          if (el) anim(el, [{ boxShadow: '0 0 0 0 rgba(255,211,77,0)' }, { boxShadow: 'inset 0 0 0 4px #ffd34d' }, { boxShadow: '0 0 0 0 rgba(255,211,77,0)' }], { duration: 420, delay: i * 70 });
        });
        F.danger();
      });
    },
    danger: function () { var p = $('st-danger'); if (p && p.classList.contains('bad')) anim(p, [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 360 }); },
    hire: function () { later(function () { var r = all('#pn-crew .crow.done').pop(); if (r && root.FX && FX.burst) FX.burst(r, 16, 0.9); }); },
    mishap: function () { later(function () { var m = document.querySelector('#pn-park .map'); if (m) anim(m, [{ transform: 'rotate(0)' }, { transform: 'rotate(-1.5deg)' }, { transform: 'rotate(1.5deg)' }, { transform: 'none' }], { duration: 400 }); F.danger(); }); },
    end: function (won) { if (won && on() && root.FX && FX.confetti) FX.confetti(80); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
