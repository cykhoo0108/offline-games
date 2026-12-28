// Pip Swap screens: Calm Swap (v1.234.0, Linked games Phase 7.1, offline-apps-design/linked-games/phase7-1/NOTES.md).
// A won level (bosses too) can be played again with no move limit: no stars, no loss, nothing saved but the game in play.
// The mode is gated: open by its own route (a World 2 boss beaten, this game's own save) or once claimed or bought in the
// Passport Collection (js/mode-gate.js reads og.link.v1; this file never writes it). The rules are in pipswap.js (S.calm).
(function (root) {
  'use strict';
  var ui = root.PipSwapUI, $ = ui.$, E = ui.E, ID = 'pipswap.mode.calm';
  var LOOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c-2-3-6.5-3-6.5 0s4.5 3 6.5 0 6.5-3 6.5 0-4.5 3-6.5 0z" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  // Open: the shared gate, or (no Linked games files) the own route read here: a World 2 boss won.
  function open() {
    var g = root.OGModeGate ? root.OGModeGate.state(ID) : null;
    if (g && g.open) return true;
    var W = E.WORLDS[1];
    return E.worldWon(ui.sv, 1, W.boss) > 0;
  }
  function task() { return 'Calm Swap opens when you beat a World 2 boss.'; }
  ui.calmBtn = function () {
    var on = open();
    return '<button class="btn calm' + (on ? '' : ' lk') + '" type="button" id="lc-calm"' + (on ? '' : ' aria-disabled="true"') +
      ' aria-label="' + (on ? 'Calm Swap: play this level with no move limit, no stars' : 'Calm Swap, locked. ' + task()) + '">' + (on ? LOOP : LOCK) + 'Calm</button>';
  };
  ui.calmLine = function () { return open() ? '' : '<p class="calm-lk" id="lc-calm-lk">' + task() + '</p>'; };
  ui.calmWire = function (n) {
    var b = $('lc-calm');
    if (!b) return;
    b.onclick = function () {
      if (!open()) { var l = $('lc-calm-lk'); if (l) { l.classList.remove('hit'); void l.offsetWidth; l.classList.add('hit'); } ui.say(task()); return; }
      ui.startLevel(n, true);
    };
  };
  // The end panel of a Calm game: done in N moves, Again (Calm) or the map. No stars, no Next.
  ui.calmPanel = function () {
    var ov = ui.ov, S = ui.S;
    ov.classList.remove('ov-boss');
    $('ov-title').textContent = 'Calm done';
    $('ov-stars').innerHTML = '';
    $('ov-text').innerHTML = (E.isBoss(S.id) ? E.label(S.id) : 'Level ' + E.label(S.id)) + ' finished in <b>' + S.used + '</b> ' + (S.used === 1 ? 'move' : 'moves') + '.';
    $('ov-sm').textContent = 'Calm Swap: no stars, your best stays as it was.';
    $('ov-next').hidden = true;
    $('ov-again').className = 'btn primary';
    if (ui.IT && ui.IT.button) ui.IT.button.hidden = true;
    ov.classList.add('show');
    $('ov-again').focus({ preventScroll: true });
  };
})(typeof window !== 'undefined' ? window : globalThis);
