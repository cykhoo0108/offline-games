// Home, Configuration > Offline (v1.250.0). A game is cached the first time it is opened (sw.js); this button
// asks the worker to cache every game now (CACHE_ALL), with a progress bar, and the note says how many games
// work offline and about how much the rest costs to download (OFFLINE_INFO, sizes from sw-files.json).
(function () {
  'use strict';
  var btn = document.getElementById('off-all'), help = document.getElementById('off-help');
  var bar = document.getElementById('off-bar'), say = document.getElementById('off-say');
  if (!btn || !('serviceWorker' in navigator)) { if (btn) btn.hidden = true; return; }
  var busy = false;

  function ask(msg, onMsg) {
    return navigator.serviceWorker.ready.then(function (reg) {
      var w = navigator.serviceWorker.controller || reg.active;
      if (!w) return;
      var ch = new MessageChannel();
      ch.port1.onmessage = function (e) { onMsg(e.data || {}); };
      w.postMessage(msg, [ch.port2]);
    });
  }
  function show(info) {
    if (!info || !info.games) return;
    if (info.ready >= info.games) {
      help.textContent = 'All ' + info.games + ' games work offline.';
      btn.textContent = 'All games work offline';
      btn.disabled = true;
      return;
    }
    help.textContent = info.ready + ' of ' + info.games + ' games work offline (each one once you have opened it).' +
      ' The rest: ' + info.size + ' to download.';
    btn.textContent = 'Make all games work offline';
    btn.disabled = busy;
  }
  function refresh() { if (!busy) ask({ type: 'OFFLINE_INFO' }, show); }

  btn.addEventListener('click', function () {
    if (busy) return;
    if (!navigator.onLine) { say.textContent = "You're offline. Try again when online."; return; }
    busy = true;
    btn.disabled = true;
    bar.hidden = false; bar.value = 0;
    say.textContent = 'Saving games\u2026';
    ask({ type: 'CACHE_ALL' }, function (m) {
      if (m.progress) { bar.max = m.progress[1]; bar.value = m.progress[0]; say.textContent = 'Saving games\u2026 ' + Math.round(100 * m.progress[0] / m.progress[1]) + '%'; }
      if (m.done || m.failed) {
        busy = false;
        bar.hidden = true;
        say.textContent = m.done ? 'Done. Every game works offline.' : 'Stopped. Tap again to go on.';
        btn.disabled = false;
        ask({ type: 'OFFLINE_INFO' }, show);
      }
    });
  });
  var open = document.getElementById('m-cfg');
  if (open) open.addEventListener('click', refresh);
  window.addEventListener('load', refresh);
})();
