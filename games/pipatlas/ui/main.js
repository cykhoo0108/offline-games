// Pip Atlas UI, part 7 (last): the home screen, the menu, the buttons; starts the page on the home screen.
(function (root) {
  'use strict';
  var U = root.AtlasUI, A = U.A, Art = U.Art, D = A.D, $ = U.$;
  function on(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn); }

  U.home = function () {
    U.show('v-home');
    var G = U.G && U.G.phase !== 'over' ? U.G : null;
    $('b-cont').hidden = !G;
    if (G) $('cont-sub').textContent = U.MODES[G.mode] + ' \u00b7 ' + A.season(G).name + ' \u00b7 ' + D.MAPS[G.map].name;
    var b = U.bests(), rows = [];
    ['A', 'B'].forEach(function (k) {
      var m = b[k] || {};
      if (m.solo) rows.push('<li><span>' + D.MAPS[k].name + ', solo</span><b>' + m.solo + '</b></li>');
      if (m.all) rows.push('<li><span>' + D.MAPS[k].name + ', with friends</span><b>' + m.all + '</b></li>');
    });
    if (b.wins) rows.push('<li><span>Solo targets beaten</span><b>' + b.wins + '</b></li>');
    $('bests').innerHTML = rows.length ? rows.join('') : '<li class="none">No games yet</li>';
    var done = root.Stats && Stats.dailyDone && Stats.dailyDone('pipatlas');
    $('daily-sub').textContent = done ? 'Done today \u2713 \u00b7 play again' : 'Solo, the same code for everyone';
  };
  U.askNew = function () { U.close('menu'); if (U.G && U.G.phase !== 'over') U.open('ask'); else U.newSetup(); };
  var howFrom = 'v-home';
  function how() {
    U.close('menu');
    if (U.view !== 'v-how') howFrom = U.view;
    U.show('v-how', howBack);
  }
  function howBack() { if (howFrom === 'v-home' || !U.G) U.home(); else if (howFrom === 'v-setup') U.show('v-setup', U.home); else U.go(); }

  $('logo').innerHTML = Art.ICON.compass;
  $('cover').innerHTML = Art.map(A.newGrid('A').map(function (t, i) {
    var pic = 'ww.....aa..www..f.aa...ww...fff........vv.........vv..';
    return t === '.' && pic[i] && pic[i] !== '.' ? pic[i] : t;
  }), 'A', { label: 'Pip Atlas' });
  on('b-cont', function () { if (U.G) U.go(); });
  on('b-new', U.askNew);
  on('daily', function () { if (U.G && U.G.phase !== 'over') { U.dailyAsk = true; U.open('ask'); } else U.newSetup(true); });
  on('b-how', how);
  on('m-how', how);
  on('how-back', howBack);
  on('b-menu', U.openMenu);
  on('m-close', function () { U.close('menu'); });
  on('m-new', U.askNew);
  on('ask-yes', function () { U.close('ask'); U.clearGame(); var d = U.dailyAsk; U.dailyAsk = false; U.newSetup(d); });
  on('ask-no', function () { U.close('ask'); U.dailyAsk = false; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') ['menu', 'ask', 'namebox'].forEach(function (id) { if (U.isOpen(id)) { e.preventDefault(); U.close(id); } });
  }, true);
  Array.prototype.forEach.call(document.querySelectorAll('.overlay'), function (o) {
    o.addEventListener('click', function (e) { if (e.target === o) U.close(o.id); });
  });
  U.wireSetup();
  U.wirePlay();
  // Zoom (review ATLAS-2, js/grid-zoom.js): squares under 44 px get a Zoom beside the hint; zoomed they are 46 px and
  // the map pans (drag) inside its place; two fingers spread or pinch to zoom. A touch then places by a tap (ui/play.js).
  U.zoom = root.GridZoom ? GridZoom.mount({ id: 'pipatlas', content: $('mapbox'), cell: '.csz', keys: '#p-hintrow', host: $('p-hintrow'), pinch: true,
    sel: function () { return null; } }) : null;
  U.wireScreens();
  U.wireHost();

  U.G = U.loadGame();
  U.home();
  // Leaving or hiding the page: the game is saved.
  root.addEventListener('pagehide', U.save);
  document.addEventListener('visibilitychange', function () { if (document.hidden) U.save(); });
})(typeof window !== 'undefined' ? window : globalThis);
