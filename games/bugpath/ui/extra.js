// Bug Path UI: the extra maps row on a world's map (v1.268.0, data/extra.js). Under the stage card: a button a map
// with its name, stars and one line (or what opens it). A tap plays it (Home's tapStage: a saved run asks first); a
// locked tap says what opens it. Home calls UI.extraRow(w) in each world's map and UI.extraBind(body) after a render.
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var BP = window.BugPath, D = window.BugPathData || {};
  var STAR = '\u2605', STAR0 = '\u2606';
  var LOCK = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function stars(n) { return '<span class="stars" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<i' + (i < n ? ' class="on"' : '') + '>' + (i < n ? STAR : STAR0) + '</i>'; }).join('') + '</span>'; }
  function lockLine(m) { var a = BP.MAPS[BP.MAPS[m].after]; return 'Win ' + (a ? a.name : 'the stage before') + ' to open'; }
  UI.extrasOf = function (wid) { return (D.EXTRA && D.EXTRA[wid]) || []; };
  // the extra maps a win on map m opens (Pond Edge opens Two Doors Down; Twin Spiral: In opens Twin Spiral: Out)
  UI.extrasAfter = function (m) { return (D.EXTRA_IDS || []).filter(function (x) { return BP.MAPS[x].after === m; }); };
  UI.extraRow = function (w) {
    var L = UI.extrasOf(w.id); if (!L.length) return '';
    return '<div class="xmaps" role="group" aria-label="Extra maps in ' + esc(w.name) + '"><p class="xh">Extra maps <small>New roads, outside the 5 stages</small></p>' + L.map(function (m) {
      var M = BP.MAPS[m], ok = BP.unlocked(UI.save, m), b = UI.save.best[m], won = !!(b && b.won), n = BP.starsOf(b);
      return '<button class="btn xmap' + (won ? ' won' : '') + (ok ? '' : ' off') + '" type="button" data-xmap="' + m + '"' + (ok ? '' : ' aria-disabled="true"') +
        ' aria-label="Extra map, ' + esc(M.name) + (ok ? won ? ', won, ' + n + (n === 1 ? ' star' : ' stars') : ', not won yet' : ', locked. ' + esc(lockLine(m))) + '">' +
        '<span class="xt"><b>' + (ok ? '' : LOCK) + esc(M.name) + '</b>' + (ok ? stars(n) : '') + '</span><small>' + esc(ok ? M.about : lockLine(m)) + '</small></button>';
    }).join('') + '</div>';
  };
  UI.extraBind = function (body) {
    body.querySelectorAll('.xmap[data-xmap]').forEach(function (b) {
      b.onclick = function () {
        var m = +b.dataset.xmap;
        if (!BP.unlocked(UI.save, m)) { if (UI.homeToast) UI.homeToast(lockLine(m) + '.'); return; }
        UI.tapStage(m);
      };
    });
  };
})();
