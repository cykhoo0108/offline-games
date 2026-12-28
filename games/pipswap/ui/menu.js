// Pip Swap screens: the Menu in play (offline-apps-design/pipswap-progress). User: 'need a way for me to restart this
// stage, or leave this stage > go to stage selection'. Resume; Restart level (asks first: a fresh try, a new board; a
// boss keeps its one board and drops); Leave to the map (that world's map; the try is kept, 'Go on with' picks it up).
(function (root) {
  'use strict';
  var ui = root.PipSwapUI, $ = ui.$, E = ui.E;
  var pm = $('pmenu'), btn = $('b-menu'), main = $('pm-main'), ask = $('pm-ask');
  function isOpen() { return pm.classList.contains('show'); }
  function open() {
    if (!ui.S || ui.S.over || ui.busy || isOpen()) return;
    ui.stopHint();
    var boss = ui.S.id !== 'daily' && E.isBoss(ui.S.id);
    $('pm-title').textContent = 'Paused';
    $('pm-text').textContent = (ui.S.id === 'daily' ? 'The Daily' : boss ? E.label(ui.S.id) + ', World ' + (E.worldOf(ui.S.id) + 1) : 'Level ' + E.label(ui.S.id)) + ': ' + (ui.S.calm ? 'Calm Swap, ' + ui.S.used + (ui.S.used === 1 ? ' move' : ' moves') + ' used.' : ui.S.moves + (ui.S.moves === 1 ? ' move' : ' moves') + ' left.');
    main.hidden = false; ask.hidden = true;
    pm.classList.add('show'); $('pm-resume').focus({ preventScroll: true });
  }
  function close(focus) { pm.classList.remove('show'); if (focus !== false) btn.focus({ preventScroll: true }); if (ui.S && !ui.S.over) ui.armHint(); }
  function askRestart() {
    var boss = ui.S.id !== 'daily' && E.isBoss(ui.S.id);
    $('pm-title').textContent = 'Restart?';
    $('pm-text').textContent = 'This try ends and the level starts again with all its moves.' + (boss ? ' Same board and drops as before.' : ' A new board.');
    main.hidden = true; ask.hidden = false; $('pm-no').focus({ preventScroll: true });
  }
  btn.addEventListener('click', open);
  $('pm-resume').addEventListener('click', function () { close(); });
  $('pm-restart').addEventListener('click', askRestart);
  $('pm-no').addEventListener('click', function () { main.hidden = false; ask.hidden = true; $('pm-title').textContent = 'Paused'; $('pm-restart').focus({ preventScroll: true }); });
  $('pm-yes').addEventListener('click', function () { close(false); ui.again(); ui.say(ui.S.calm ? 'Restarted. Calm Swap: no move limit.' : 'Restarted. ' + ui.S.moves + ' moves.'); });
  $('pm-leave').addEventListener('click', function () { close(false); ui.toMap(); });
  pm.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!ask.hidden) $('pm-no').click(); else close(); return; }
    if (e.key === 'Tab') {   // keep focus in the panel
      var bs = Array.prototype.filter.call(pm.querySelectorAll('button'), function (b) { return b.offsetParent; }), i = bs.indexOf(document.activeElement);
      e.preventDefault(); bs[(i + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus();
    }
    e.stopPropagation();   // H and the board's keys wait while the menu is open
  });
  pm.addEventListener('click', function (e) { if (e.target === pm) close(); });   // a tap off the panel resumes
  ui.menuOpen = isOpen;
})(window);
