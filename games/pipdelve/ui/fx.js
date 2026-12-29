// Pip Delve effects: a card flies to where it goes, a hit card shakes, "-6" / "+5" float up from the health bar,
// new room cards flip in. Motion only: reads no rules and changes no state. Off with Effects off (js/fx.js) or
// reduced motion; the live line says the same news in words either way.
(function (root) {
  'use strict';
  var doc = root.document;
  var mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var F = {};
  F.calm = function () { return !!((mq && mq.matches) || (root.FX && root.FX.on && !root.FX.on())); };

  // A copy of el flies from its box to the box of target (or a point), then goes. done() runs at the end (or at once).
  F.fly = function (el, target, o, done) {
    o = o || {};
    if (F.calm() || !el || !target || !el.animate) { if (done) done(); return; }
    var a = el.getBoundingClientRect(), b = target.getBoundingClientRect();
    var ghost = el.cloneNode(true);
    ghost.classList.remove('sel', 'kept');
    ghost.removeAttribute('id');
    ghost.style.cssText = 'position:fixed;left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;margin:0;z-index:70;pointer-events:none;';
    doc.body.appendChild(ghost);
    var dx = b.left + (b.width - a.width) / 2 - a.left, dy = b.top + (b.height - a.height) / 2 - a.top, s = o.scale || 1;
    var anim = ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 24) + 'px) scale(' + (1 + s) / 2 + ')', opacity: 1, offset: 0.5 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: o.fade ? 0 : 1 }
    ], { duration: o.ms || 320, easing: 'cubic-bezier(.3,.7,.3,1)' });
    var end = function () { ghost.remove(); if (done) done(); done = null; };
    anim.onfinish = end;
    setTimeout(end, (o.ms || 320) + 200);   // shortcut: a backstop if the animation never finishes (tab hidden)
  };
  F.shake = function (el) {
    if (F.calm() || !el || !el.animate) return;
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }], { duration: 260 });
  };
  // "-6" or "+5" over the health bar, at the bar's new end.
  F.float = function (bar, text, good, frac) {
    if (F.calm() || !bar) return;
    var r = bar.getBoundingClientRect(), t = doc.createElement('span');
    t.className = 'pd-float' + (good ? ' good' : '');
    t.textContent = text;
    t.setAttribute('aria-hidden', 'true');
    t.style.left = (r.left + r.width * Math.max(0.05, Math.min(0.95, frac))) + 'px';
    t.style.top = (r.top - 4) + 'px';
    doc.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1000);
  };
  // New cards flip in one after another.
  F.deal = function (els) {
    if (F.calm()) return;
    els.forEach(function (el, i) {
      if (!el.animate) return;
      el.animate([{ transform: 'translateY(-14px) rotateY(90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 260, delay: i * 90, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'backwards' });
    });
  };

  root.DelveFx = F;
})(typeof window !== 'undefined' ? window : globalThis);
