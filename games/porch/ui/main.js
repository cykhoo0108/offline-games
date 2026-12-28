// Pip Porch screens, part 5 (last): starts the page. Buttons, keys, hold Next for Pass to, Exit saves.
(function (root) {
  'use strict';
  var ui = root.PorchUI, $ = ui.$, doc = root.document;
  $('deco').innerHTML = root.PorchArt.deco;
  ui.load();
  ui.setupEvents();
  ui.journalEvents();

  // Next: a tap is Next; holding it (pass the phone, 3+ names) opens Pass to.
  var hold = 0, held = false;
  var nb = $('b-next');
  nb.addEventListener('pointerdown', function () {
    held = false; clearTimeout(hold);
    if (ui.S && ui.S.mode === 'pass' && ui.S.names.length > 2) hold = setTimeout(function () { held = true; ui.openPass(); }, 550);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { nb.addEventListener(ev, function () { clearTimeout(hold); }); });
  nb.addEventListener('contextmenu', function (e) { if (ui.S && ui.S.mode === 'pass') e.preventDefault(); });
  nb.addEventListener('click', function () { if (held) { held = false; return; } ui.next(); });
  $('b-skip').addEventListener('click', ui.skip);
  $('b-skip2').addEventListener('click', ui.skip);
  $('b-level').addEventListener('click', ui.nextLevel);
  $('b-pass').addEventListener('click', ui.openPass);
  $('steps').addEventListener('click', function (e) { var b = e.target.closest('[data-lv]'); if (b && !b.disabled) ui.pickLevel(+b.getAttribute('data-lv')); });
  $('b-lv-go').addEventListener('click', ui.startLevel);
  $('b-lv-more').addEventListener('click', ui.more);
  $('b-again').addEventListener('click', function () { ui.go(ui.endKind === 'journal' ? 'journal' : 'setup'); });
  $('pass-list').addEventListener('click', function (e) { var b = e.target.closest('[data-to]'); if (b) ui.passTo(+b.getAttribute('data-to')); });
  $('pass-x').addEventListener('click', function () { $('pass').classList.remove('show'); nb.focus(); });
  $('cf-yes').addEventListener('click', function () { var f = ui._cf; ui.closeAsk(); if (f) f(); });
  $('cf-no').addEventListener('click', ui.closeAsk);
  $('b-how').addEventListener('click', function () { ui.howFrom = ui.view; ui.show('how'); });
  $('how-back').addEventListener('click', ui.back);

  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if ($('pass').classList.contains('show')) { $('pass').classList.remove('show'); e.preventDefault(); return; }
      if ($('confirm').classList.contains('show')) { ui.closeAsk(); e.preventDefault(); return; }
    }
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
    if (typing || e.ctrlKey || e.metaKey || e.altKey || ui.view !== 'talk') return;
    if ($('pass').classList.contains('show') || $('confirm').classList.contains('show')) return;
    var k = e.key.toLowerCase();
    if (k === 'n') { e.preventDefault(); ui.next(); }
    else if (k === 's' && !$('b-skip').hidden) { e.preventDefault(); ui.skip(); }
  });
  // Exit (and leaving the page): the talk is saved as it is; Go on opens it again.
  doc.addEventListener('og:exit', function () { ui.save(); });
  root.addEventListener('pagehide', function () { ui.save(); });

  ui.go('setup');
  doc.documentElement.setAttribute('data-ready', '1');
})(typeof window !== 'undefined' ? window : globalThis);
