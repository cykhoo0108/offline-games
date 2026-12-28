// Pip Rows effects: dice tumble on a roll, the pencil X draws in, "+n" floats by your score, the LOCKED stamp drops
// with a small shake, a pop for a win. Motion only (CSS classes in css/end.css under html.rows-fx), never rules.
// Off with the Effects switch (js/fx.js) and with reduced motion: then the page simply shows the end state.
(function (root) {
  'use strict';
  var U = root.PipRowsUI, doc = root.document, $ = U.$;
  function allowed() { return !!(root.FX && root.FX.on() && !root.FX.reduced()); }
  function sync() { doc.documentElement.classList.toggle('rows-fx', allowed()); }
  sync();
  root.addEventListener && root.addEventListener('focus', sync);
  function plus(n, el) {
    if (!el || !allowed()) return;
    var rc = el.getBoundingClientRect(), s = doc.createElement('span');
    s.className = 'plus'; s.textContent = '+' + n; s.setAttribute('aria-hidden', 'true');
    s.style.left = (rc.left + rc.width / 2) + 'px'; s.style.top = rc.top + 'px';
    doc.body.appendChild(s);
    var a = s.animate ? s.animate([{ opacity: 0, transform: 'translate(-50%, -20%)' }, { opacity: 1, offset: 0.25 }, { opacity: 0, transform: 'translate(-50%, -180%)' }], { duration: 900, easing: 'ease-out' }) : null;
    if (a) a.onfinish = function () { s.remove(); }; else setTimeout(function () { s.remove(); }, 900);
  }
  U.fx = {
    after: function (ev) {
      sync();
      if (!ev.length || !allowed()) return;
      ev.forEach(function (e) {
        if (e.k === 'roll') {
          var t = $('tray'); t.classList.remove('rolling'); void t.offsetWidth; t.classList.add('rolling');
          setTimeout(function () { t.classList.remove('rolling'); }, 700);
        } else if (e.k === 'cross') {
          var p = U.S.G.players[e.who], n = p.x[e.r].length + (p.lk[e.r] ? 1 : 0);
          plus(n, doc.querySelector('#players [data-pl="' + e.who + '"] b'));
        } else if (e.k === 'lock') {
          var sh = $('sheet'); sh.classList.remove('shake'); void sh.offsetWidth; sh.classList.add('shake');
        } else if (e.k === 'miss' && root.FX.flash) {
          try { root.FX.vibrate && root.FX.vibrate(30); } catch (x) { /* none */ }
        }
      });
    },
    end: function (won) {
      sync();
      if (won && allowed() && root.FX.confetti) { try { root.FX.confetti(); } catch (x) { /* none */ } }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
