// Big-win moment (v1.254.0; design offline-apps-design/new-ideas/big-win): a short card over the win panel for the
// wins that matter most (Pip Climb: a run won, a new best level; Pip Parade: a world cleared, a stage's first 3 stars).
// About 2 s: the card springs in with gold rays, a crown or 3 stars pop, paper confetti (js/fx.js). A tap, Esc,
// Enter or Space skips it. Reduced motion (or the game's own calm flag): no movement, it fades in and out. Effects
// off: nothing shows. Words only: the win panel under it says the same news, so it is aria-hidden. Never touches
// game state, rewards or timers the game reads. Styles: css/bigwin.css.
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc) return;
  var mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var el = null, timer = 0, gone = 0;
  var STAR = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 3l4.6 9.3 10.2 1.5-7.4 7.2 1.8 10.2L18 26.4l-9.2 4.8 1.8-10.2-7.4-7.2 10.2-1.5z" fill="#e6ad1f" stroke="#7a5a1c" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  var CROWN = '<svg viewBox="0 0 64 44" aria-hidden="true"><path d="M6 36 3 10l15 12L32 4l14 18 15-12-3 26z" fill="#e6ad1f" stroke="#7a5a1c" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="6" y="35" width="52" height="6" rx="2" fill="#d9a63a" stroke="#7a5a1c" stroke-width="2"/><circle cx="32" cy="24" r="3.6" fill="#c0392b"/><circle cx="18" cy="27" r="2.6" fill="#2f6fc0"/><circle cx="46" cy="27" r="2.6" fill="#2e7d4f"/></svg>';
  function fxOff() { return !!(root.FX && root.FX.on && !root.FX.on()); }
  function calm(o) { return !!((o && o.calm) || (mq && mq.matches)); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function key(e) {
    if (!el || (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); skip();
  }
  function done() {
    clearTimeout(timer); clearTimeout(gone);
    root.removeEventListener('keydown', key, true);
    if (el) el.remove();
    doc.body.classList.remove('bw-on');
    el = null;
  }
  // Fade out, then go. The layer keeps catching taps while it fades, so a skip tap never lands on a button under it.
  function skip() {
    if (!el || el.classList.contains('bw-out')) return;
    clearTimeout(timer);
    el.classList.add('bw-out');
    gone = setTimeout(done, el.classList.contains('calm') ? 160 : 200);
  }
  // o: { title, sub, art: 'crown' | 'stars', stars (1-3, for art 'stars'), calm, ms }
  function show(o) {
    if (!o || !o.title || fxOff() || !doc.body) return null;
    done();
    var c = calm(o), n = Math.max(1, Math.min(3, o.stars || 3));
    var art = o.art === 'stars' ? '<span class="bw-stars">' + new Array(n + 1).join('<i>' + STAR + '</i>') + '</span>' : '<span class="bw-crown">' + CROWN + '</span>';
    el = doc.createElement('div');
    el.className = 'bw' + (c ? ' calm' : '');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="bw-card"><span class="bw-rays"></span>' + art + '<b class="bw-t">' + esc(o.title) + '</b>' +
      (o.sub ? '<span class="bw-s">' + esc(o.sub) + '</span>' : '') + '</div><span class="bw-skip">Tap to skip</span>';
    el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); skip(); });
    doc.body.appendChild(el);
    doc.body.classList.add('bw-on');
    root.addEventListener('keydown', key, true);
    if (!c && root.FX && root.FX.confetti) root.FX.confetti(70);
    timer = setTimeout(skip, o.ms || (c ? 1500 : 1900));
    return el;
  }
  root.BigWin = { show: show, skip: skip, up: function () { return !!el; } };
})(typeof window !== 'undefined' ? window : globalThis);
