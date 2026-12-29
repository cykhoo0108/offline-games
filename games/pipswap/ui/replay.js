// Pip Swap screens: Replay new boards (v1.268.1). v1.264.0 put 20 levels on a new board and kept their old stars. The
// button by Hints and Effects shows while one of them has stars; a sheet asks first, then E.replayNew (ps-tiers.js)
// clears the stars of those 20 only and keeps every level open. Esc, No or a tap off the sheet: nothing changes.
(function (root) {
  'use strict';
  var ui = root.PipSwapUI, $ = ui.$, E = ui.E;
  var sheet = $('rpl'), btn = $('b-replay');
  function isOpen() { return sheet.classList.contains('show'); }
  function paint() { btn.hidden = !E.replayable(ui.sv).length; }
  function lv(n) { return n + (n === 1 ? ' level' : ' levels'); }
  // "World 1: 12, 14, Boss 1. World 2: 33." for the levels it clears
  function list(ids) {
    var by = {};
    ids.forEach(function (n) { var w = E.worldOf(n); (by[w] = by[w] || []).push(E.label(n)); });
    return Object.keys(by).map(function (w) { return 'World ' + (+w + 1) + ': ' + by[w].join(', ') + '.'; }).join(' ');
  }
  function open() {
    var ids = E.replayable(ui.sv); if (!ids.length || isOpen()) return;
    $('rp-text').textContent = 'These levels got new boards. This clears your stars on ' + (ids.length === 1 ? 'the one' : 'the ' + ids.length) + ' you won, so you can win them fresh.';
    $('rp-list').textContent = list(ids);
    $('rp-yes').textContent = 'Yes, clear ' + lv(ids.length);
    sheet.classList.add('show'); $('rp-no').focus({ preventScroll: true });
  }
  function close() { sheet.classList.remove('show'); if (!btn.hidden) btn.focus({ preventScroll: true }); }
  function yes() {
    var ids = E.replayNew(ui.sv);
    ui.save(); sheet.classList.remove('show'); ui.buildMap();
    (btn.hidden ? $('play-next') : btn).focus({ preventScroll: true });
    ui.toast(lv(ids.length) + ' cleared. Play the new boards fresh.');
    ui.say('Stars cleared on ' + lv(ids.length) + '. They stay open.');
  }
  btn.addEventListener('click', open);
  $('rp-no').addEventListener('click', close);
  $('rp-yes').addEventListener('click', yes);
  sheet.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {   // two buttons: keep focus in the sheet
      e.preventDefault(); (document.activeElement === $('rp-yes') ? $('rp-no') : $('rp-yes')).focus();
    }
    e.stopPropagation();
  });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
  var bm = ui.buildMap;
  ui.buildMap = function () { var r = bm.apply(this, arguments); paint(); return r; };
  paint();
  ui.replayOpen = isOpen;
})(window);
