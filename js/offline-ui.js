// Home, Configuration > Offline (v1.250.0). The worker caches the shell and My games on install, then every other
// game in the background (v1.269.0 HO-01: js/app.js sends CACHE_ALL). The note says how many games are ready offline
// (OFFLINE_INFO, sizes from sw-files.json); while the background run goes, it joins it (CACHE_ALL again) and shows
// its progress. The button starts the same run by hand (Save-Data, or a run that stopped).
(function () {
  'use strict';
  var btn = document.getElementById('off-all'), help = document.getElementById('off-help');
  var bar = document.getElementById('off-bar'), say = document.getElementById('off-say');
  if (!btn || !('serviceWorker' in navigator)) { if (btn) btn.hidden = true; return; }
  var busy = false, tick = 0, sheet = btn.closest('dialog');

  function ask(msg, onMsg) {
    return navigator.serviceWorker.ready.then(function (reg) {
      var w = navigator.serviceWorker.controller || reg.active;
      if (!w) return;
      var ch = new MessageChannel();
      ch.port1.onmessage = function (e) { onMsg(e.data || {}); };
      w.postMessage(msg, [ch.port2]);
    });
  }
  function count(info) { return info.ready + ' of ' + info.games + ' games ready offline.'; }
  function show(info) {
    if (!info || !info.games) return;
    if (info.ready >= info.games) {
      help.textContent = count(info);
      btn.textContent = 'All games ready offline';
      btn.disabled = true;
      return;
    }
    if (info.busy && !busy) { run(); return; }
    help.textContent = count(info) + (busy ? ' Saving the rest\u2026' : ' The rest: ' + info.size + ' to download.');
    btn.textContent = 'Make all games work offline';
    btn.disabled = busy;
    // The background run may start a moment after the sheet opens: look again while it is open.
    if (!busy && sheet && sheet.open) setTimeout(refresh, 2000);
  }
  function refresh() { if (!busy) ask({ type: 'OFFLINE_INFO' }, show); }
  function pct(p) { return 'Saving games\u2026 ' + (p[1] ? Math.round(100 * p[0] / p[1]) : 0) + '%'; }

  // Start the run, or join the one already going.
  function run() {
    busy = true;
    btn.disabled = true;
    bar.hidden = false; bar.value = 0;
    say.textContent = 'Saving games\u2026';
    var note = function () { ask({ type: 'OFFLINE_INFO' }, function (info) { if (busy && info && info.games) help.textContent = count(info) + ' Saving the rest\u2026'; }); };
    note();
    tick = setInterval(note, 2000);   // the count goes up as each game is in
    ask({ type: 'CACHE_ALL' }, function (m) {
      if (m.progress) { bar.max = m.progress[1]; bar.value = m.progress[0]; say.textContent = pct(m.progress); }
      if (m.done || m.failed) {
        busy = false;
        clearInterval(tick);
        bar.hidden = true;
        say.textContent = m.done ? 'Done. Every game works offline.' : 'Stopped. Tap again to go on.';
        btn.disabled = false;
        ask({ type: 'OFFLINE_INFO' }, show);
      }
    });
  }
  btn.addEventListener('click', function () {
    if (busy) return;
    if (!navigator.onLine) { say.textContent = "You're offline. Try again when online."; return; }
    run();
  });
  var open = document.getElementById('m-cfg');
  if (open) open.addEventListener('click', refresh);
  window.addEventListener('load', refresh);
})();
