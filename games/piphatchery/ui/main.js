// Pip Hatchery UI, part 11 (last): home buttons, the menu, swipe and keys for the panels, the strip chips, wiring;
// starts the page on the home screen.
(function (root) {
  'use strict';
  var U = root.HatchUI, H = U.H, Art = U.Art, D = H.D, $ = U.$;
  function on(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn); }

  U.askNew = function () { U.close('menu'); if ((U.G && U.G.phase !== 'over') || (U.HOST && !U.HOST.over)) U.open('ask'); else U.newSetup(); };
  var howFrom = 'v-home';
  function how() { U.close('menu'); if (U.view !== 'v-how') howFrom = U.view; U.show('v-how', howBack); }
  function howBack() { if (howFrom === 'v-home' || (!U.G && !U.HOST)) U.home(); else if (howFrom === 'v-setup') U.show('v-setup', U.home); else U.go(); }
  U.openMenu = function () {
    var c = U.G || U.HOST;
    $('m-code').textContent = c ? 'Game code ' + c.code + ' \u00b7 ' + D.MAPS[c.map].name : '';
    U.open('menu');
  };

  $('logo').innerHTML = Art.ic('egg', 22);
  $('cover').innerHTML = Art.cover();
  $('decos').innerHTML = Art.decos();
  on('b-cont', function () { U.go(); });
  on('b-new', U.askNew);
  on('daily', function () { if (U.G && U.G.phase !== 'over') { U.dailyAsk = true; U.open('ask'); } else U.newSetup(true); });
  on('b-how', how); on('m-how', how); on('how-back', howBack);
  on('b-menu', U.openMenu);
  on('m-close', function () { U.close('menu'); });
  on('m-new', U.askNew);
  on('ask-yes', function () { U.close('ask'); var d = U.dailyAsk; U.dailyAsk = false; U.clearGame(); U.newSetup(d); });
  on('ask-no', function () { U.close('ask'); U.dailyAsk = false; });
  on('b-jump', function () { U.set.jump = !U.set.jump; U.saveSet(); $('b-jump').setAttribute('aria-pressed', String(U.set.jump)); });

  // Tabs, swipe (scroll-snap) and keys.
  $('tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-pane]'); if (b) U.toPane(+b.dataset.pane); });
  var st = 0;
  $('track').addEventListener('scroll', function () {
    clearTimeout(st);
    st = setTimeout(function () {
      if (U.autoScroll && Date.now() < U.autoScroll) return;   // our own scrollTo, not a swipe
      var t = $('track'), i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
      if (i !== U.pane) U.toPane(i, true);
    }, 90);
  });
  // A drag on the map while placing moves the ghost, not the panels.
  $('track').addEventListener('touchstart', function (e) { if (e.target.closest('.map') && U.placing && U.placing()) $('track').classList.add('lock'); }, { passive: true });
  $('track').addEventListener('touchend', function () { $('track').classList.remove('lock'); }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { ['menu', 'ask', 'namebox', 'pick'].forEach(function (id) { if (U.isOpen(id)) { e.preventDefault(); U.close(id); } }); return; }
    if (U.view !== 'v-play' || document.querySelector('.overlay.show') || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) return;
    if (/^[1-5]$/.test(e.key)) { U.toPane(+e.key - 1); return; }
    if (U.pane === 1 && U.placing && U.placing()) return;   // arrows move the ghost (ui/park.js)
    if (e.key === 'ArrowRight' && e.target.closest && !e.target.closest('.map')) { U.toPane(U.pane + 1); }
    if (e.key === 'ArrowLeft' && e.target.closest && !e.target.closest('.map')) { U.toPane(U.pane - 1); }
  });
  // Strip: the danger pair lists where danger came from; To place jumps to Park.
  $('strip').addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.id === 'st-place') { U.toPane(1); return; }
    if (t.id === 'st-danger') {
      var s = U.me(), from = s.ev.filter(function (x) { return x.t === 'danger' || (x.t === 'hatch' && !x.free); }).slice(-8).map(function (x) {
        return x.t === 'hatch' ? H.BEAST[x.kind].name + ' hatched: ' + H.BEAST[x.kind].danger : (x.src === 'job' ? 'Job cost: ' : 'Left-over die: ') + x.n;
      });
      U.choose('Shields ' + s.S + ' \u00b7 Danger ' + s.Dg, (s.Dg - s.S > s.E ? (s.Dg - s.S - s.E) + ' beasts get out on park day unless you add shields. ' : 'All danger is covered. ') + (from.length ? 'Lately: ' + from.join('; ') + '.' : ''),
        s.C >= 2 && U.G.phase !== 'draft' ? [{ label: 'Swap 2 coins for 1 Shield', v: 'S', primary: true }] : [], function () { U.act(function () { return H.swap(s, 'S'); }); });
    }
  });
  Array.prototype.forEach.call(document.querySelectorAll('.overlay'), function (o) { o.addEventListener('click', function (e) { if (e.target === o) U.close(o.id); }); });

  U.wireDice(); U.wirePark(); U.wireLab(); U.wireCrew(); U.wireScore(); U.wireSetup(); U.wireHost();
  root.addEventListener('resize', function () { if (U.view === 'v-play') U.toPane(U.pane, true); });

  U.load();
  if (/[#?&]daily\b/.test(location.hash + location.search) && !(U.G && U.G.phase !== 'over')) U.newSetup(true);
  else U.home();
  root.addEventListener('pagehide', U.save);
  document.addEventListener('visibilitychange', function () { if (document.hidden) U.save(); });
})(typeof window !== 'undefined' ? window : globalThis);
