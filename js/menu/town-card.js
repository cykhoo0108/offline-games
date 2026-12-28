// Home menu, Linked games Phase 4 (v1.228.0, offline-apps-design/linked-games/phase4/): the Pip Town card under the
// Rewards card. Your Pip in its look, a scene, its words, and Visit. Shows once you have a stamp and Linked games is on.
// v1.240.0 (offline-apps-design/linked-games/town-scenes/): the swap button picks the scene (Town, Climb Yard, ...) in a
// small Card scene panel; a locked scene shows grey with its task. Saved in og.town.scene.v1. The art is light in both
// themes (it sits in its own window); the frame and the panel follow the app theme.
// Rules: js/link-town.js; scenes: js/town-scenes.js (+ js/town-scene-climb.js); art: js/town-art.js; styles: css/town-card.css.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, A = root.OGTownArt, S = root.OGTownScenes, doc = root.document;
  if (!L || !L.townOf || !U || !A || !S || !doc || !doc.getElementById('twc')) return;
  var $ = function (id) { return doc.getElementById(id); };
  var CROSS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var TICK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var shown = '';

  function ctx() { var st = U.store(); return { s: L.read(st), store: st, L: L, U: U, A: A, M: root.OGMasteryArt }; }
  function sky(sc, c, pip) { return '<span class="twc-sky ' + sc.cls + '"><span class="twc-pip">' + pip + '</span><span class="twc-row">' + sc.row(c) + '</span></span>'; }

  function draw(swap) {
    var c = ctx(), card = $('twc');
    card.hidden = !c.s.on || !Object.keys(c.s.stamps).length;
    if (card.hidden) return;
    var sc = S.pick(S.read(c.store), c), w = sc.words(c), win = $('twc-sky');
    win.className = 'twc-sky ' + sc.cls;
    $('twc-pip').innerHTML = A.pip(L.wearOf(c.s), { wave: true });
    $('twc-row').innerHTML = sc.row(c);
    $('twc-n').textContent = w.n;
    $('twc-r').textContent = w.r;
    $('twc-a').setAttribute('href', sc.href);
    $('twc-a').setAttribute('aria-label', w.label);
    $('twc-sw').setAttribute('aria-label', 'Card scene: ' + sc.name + '. Change');
    if (swap && shown && shown !== sc.id && root.FX && root.FX.on() && !root.FX.reduced() && win.animate) {
      win.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    }
    card.dataset.scene = shown = sc.id;
  }

  // ---- the Card scene panel
  function sheet() {
    var d = $('twc-sheet');
    if (d) return d;
    d = doc.createElement('dialog');
    d.className = 'm-sheet cfg-sheet twc-sheet'; d.id = 'twc-sheet'; d.setAttribute('aria-labelledby', 'twc-sh-h');
    d.innerHTML = '<div class="cfg-top"><h2 id="twc-sh-h">Card scene</h2><button type="button" class="hq-x" data-close aria-label="Close">' + CROSS + '</button></div>' +
      '<p class="cfg-l">What the Pip Town card shows</p><div class="twc-opts" id="twc-opts" role="group" aria-label="Card scene"></div>';
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-scene]');
      if (e.target === d || e.target.closest('[data-close]')) close();
      else if (b && b.getAttribute('aria-disabled') !== 'true') { S.save(U.store(), b.dataset.scene); close(); draw(true); }
    });
    d.addEventListener('close', function () { $('twc-sw').focus(); });
    doc.body.appendChild(d);
    return d;
  }
  function close() { var d = $('twc-sheet'); if (d && d.open) { if (d.close) d.close(); else { d.removeAttribute('open'); $('twc-sw').focus(); } } }
  function fill() {
    var c = ctx(), cur = S.pick(S.read(c.store), c).id, pip = A.pip(L.wearOf(c.s), {});
    $('twc-opts').innerHTML = S.list().map(function (sc) {
      var o = S.isOpen(sc, c), on = sc.id === cur;
      return '<button type="button" class="twc-opt' + (o.open ? '' : ' off') + '" data-scene="' + sc.id + '" aria-pressed="' + on + '"' + (o.open ? '' : ' aria-disabled="true"') + '>' +
        '<span class="twc-mini" aria-hidden="true">' + sky(sc, c, pip) + '</span><span class="twc-ot"><b>' + U.esc(sc.name) + '</b><small>' + U.esc(o.open ? sc.line : o.task) + '</small></span>' +
        '<span class="twc-ok">' + (on ? TICK + '<span>Showing</span>' : '') + '</span></button>';
    }).join('');
  }
  function open() {
    var d = sheet();
    fill();
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
    var b = d.querySelector('.twc-opt[aria-pressed="true"]');
    if (b) b.focus();
  }
  $('twc-sw').addEventListener('click', open);

  draw();
  function again() { draw(); if ($('twc-sheet') && $('twc-sheet').open) fill(); }
  root.addEventListener('pageshow', again);
  root.addEventListener('storage', function (e) { if (e.key === L.KEY || e.key === S.KEY || e.key === 'og.dice.meta.v1') again(); });
  root.addEventListener('focus', again);
})(typeof window !== 'undefined' ? window : globalThis);
