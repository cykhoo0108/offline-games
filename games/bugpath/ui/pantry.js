// Bug Path UI: Pantry Raid (Linked games Phase 7.2, offline-apps-design/linked-games/phase7-2/pantry/NOTES.md).
// The Pantry Raid card at the end of the Worlds carousel (after The Roof), its lock (js/mode-gate.js), the start, the
// record in its own key (og.bugpath.pantry.v1) and the box on the end panel. The rules are logic/pantry.js.
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var BP = window.BugPath, ID = BP.PANTRY_ITEM, MAP = BP.PANTRY_MAP, ROOF = [26, 27, 28, 29, 30];
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function store() { try { return window.localStorage; } catch (e) { return null; } }
  var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  // The lock: Linked games' item (own route: all 5 Roof stages won). Without js/mode-gate.js, the own route alone.
  function gate() {
    var g = window.OGModeGate ? window.OGModeGate.state(ID) : null;
    if (g && g.need) return g;
    var have = ROOF.filter(function (m) { return UI.save && UI.save.best[m] && UI.save.best[m].won; }).length;
    return { open: have >= 5, ready: false, have: have, need: 5, task: 'Win all 5 stages of The Roof', line: have >= 5 ? '' : 'Win all 5 stages of The Roof to open it. ' + have + ' of 5.' };
  }
  function isOpen() { return !!gate().open; }
  function rec() { return BP.pantryRead(store()); }
  function seed() { var a = new Uint32Array(1); try { window.crypto.getRandomValues(a); } catch (e) { a[0] = Math.floor(Math.random() * 0xffffffff); } return a[0] || 1; }
  UI.pantryOpen = isOpen; UI.pantrySeed = seed; UI.pantryRec = rec; UI.pantryGate = gate;

  // A run that ends (lost, left, restarted): one more run and the best kept, once a run.
  UI.pantryEnd = function () {
    var s = UI.s; if (!s || !s.endless) return null;
    if (s.ptDone) return s.ptDone;
    var r = rec(), res;
    if (s.wave > 0) { res = BP.pantryNote(r, s); BP.pantryWrite(store(), r); } else res = { held: 0, best: r.best, newBest: false };   // (not started: nothing counts)
    s.ptDone = res;
    return res;
  };

  // ---- the card (a .world card, data-w 7, after the 6 worlds) and its dot
  function art() {   // shelves with jars, a flour sack and ants (drawn; light only)
    var jar = function (x, y, w, h, c, lid) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="' + c + '" stroke="#5a4630" stroke-width="1.4"/><rect x="' + (x - 1) + '" y="' + (y - 5) + '" width="' + (w + 2) + '" height="6" rx="2" fill="' + lid + '" stroke="#5a4630" stroke-width="1.2"/>'; };
    var ant = function (x, y) { return '<g fill="#3a2a1a"><circle cx="' + x + '" cy="' + y + '" r="2.4"/><circle cx="' + (x + 4) + '" cy="' + y + '" r="2"/><circle cx="' + (x - 4) + '" cy="' + (y + 0.5) + '" r="2.8"/></g>'; };
    return '<svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect width="320" height="120" fill="#efe3c8"/>' +
      [0, 40, 80, 120, 160, 200, 240, 280].map(function (x) { return '<rect x="' + x + '" width="2" height="120" fill="#e2d2b0"/>'; }).join('') +
      '<rect x="0" y="52" width="320" height="8" fill="#b98a55" stroke="#7a5532" stroke-width="1.2"/><rect x="0" y="104" width="320" height="8" fill="#b98a55" stroke="#7a5532" stroke-width="1.2"/>' +
      jar(18, 24, 26, 28, '#f6d27a', '#d9534f') + jar(52, 30, 22, 22, '#f1ede4', '#4f8a5b') + jar(206, 22, 30, 30, '#e8a25c', '#6d8fc9') + jar(244, 32, 20, 20, '#f4e7c4', '#d9534f') +
      jar(96, 78, 24, 26, '#c9e3f1', '#e3b23c') + jar(276, 74, 26, 30, '#f6d27a', '#4f8a5b') +
      '<path d="M140 104c-6-30 4-40 22-40s28 10 22 40z" fill="#d8c19a" stroke="#5a4630" stroke-width="1.4"/><path d="M150 66c6 4 18 4 24 0" fill="none" stroke="#5a4630" stroke-width="1.4"/>' +
      '<text x="162" y="92" font-family="Georgia, serif" font-size="11" text-anchor="middle" fill="#5a4630">FLOUR</text>' +
      ant(92, 50) + ant(110, 49) + ant(190, 101) + '</svg>';
  }
  UI.pantryCard = function (k) {
    var g = gate(), r = rec(), head = '<div class="wtop"><span class="wn pt">\u221e</span><div class="wt"><b>Pantry Raid</b><small>' + esc(BP.MAPS[MAP].about) + '</small></div></div>';
    var tags = '<div class="tags"><span>endless</span><span>tree on</span><span>best wave</span></div>';
    if (!g.open) {
      return '<section class="world wc-pt pantry locked" data-w="7" style="--i:' + k + '" tabindex="0" role="button" aria-label="Pantry Raid, locked. ' + esc(g.line) + '">' +
        '<span class="wart ptart" aria-hidden="true">' + art() + '</span><span class="lockb" aria-hidden="true">' + LOCK + '</span>' +
        '<div class="wb">' + head + '<div class="lockl wst off"><b>' + esc(g.ready ? 'Ready in your Passport Collection' : 'Roof stages won') + '</b><span class="nn">' + g.have + '/' + g.need + '</span><span class="pbar"><i data-to="' + (g.need ? g.have / g.need : 0) + '"></i></span></div>' +
        '<p class="ptline">' + esc(g.line) + '</p>' + tags + '</div></section>';
    }
    return '<section class="world wc-pt pantry" data-w="7" style="--i:' + k + '" tabindex="0" role="button" aria-label="Pantry Raid. Best: wave ' + r.best + ', ' + r.runs + (r.runs === 1 ? ' run' : ' runs') + '. Play.">' +
      '<span class="wart ptart" aria-hidden="true">' + art() + '</span><div class="wb">' + head +
      '<div class="wst ptbest"><span>Best</span> <b>' + (r.best ? 'wave ' + r.best : '\u2014') + '</b> <small>' + r.runs + (r.runs === 1 ? ' run' : ' runs') + '</small></div>' +
      tags + '<p class="cnext">Your tree counts. No Crumbs, no stars: just how far.</p></div></section>';
  };
  UI.pantryDot = function () { return '<i data-w="7"' + (isOpen() ? '' : ' class="off"') + '>\u221e</i>'; };
  UI.pantryBind = function (body, carTo) {
    var c = body.querySelector('.wcar .world.pantry'); if (!c) return;
    var go = function () {
      if (c.classList.contains('locked')) {
        if (UI.homeToast) UI.homeToast(gate().line);
        if (!reduced() && c.animate) c.animate([0, -6, 5, -4, 3, -2, 1, 0].map(function (x) { return { transform: 'translateX(' + x + 'px)' }; }), { duration: 420, easing: 'linear' });
        return;
      }
      if (UI.tapStage) UI.tapStage(MAP); else UI.begin(MAP);
    };
    c.onclick = go;
    c.onkeydown = function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); return; }
      var to = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? c.previousElementSibling : e.key === 'Home' ? c.parentNode.firstElementChild : null;
      if (to) { e.preventDefault(); to.focus({ preventScroll: true }); if (carTo) carTo(to); }
    };
  };

  // ---- the end panel box: waves held, best, runs
  UI.pantryOver = function (mapsEl, res) {
    var r = rec(); res = res || { held: BP.pantryHeld(UI.s), best: r.best, newBest: false };
    mapsEl.className = 'maps ptbox';
    mapsEl.innerHTML = '<div class="crbox" role="group" aria-label="Pantry Raid">' +
      '<p><span>Waves held</span><b>' + res.held + '</b></p>' +
      '<p class="' + (res.newBest ? 'sl' : '') + '"><span>' + (res.newBest ? 'New best!' : 'Best') + '</span><b>wave ' + r.best + '</b></p>' +
      '<p class="tot"><span>Runs</span><b>' + r.runs + '</b></p></div>' +
      '<p class="ptnote">No Crumbs or stars here. Each run brings new waves.</p>';
    mapsEl.dataset.say = res.held + ' waves held. Best: wave ' + r.best + '. ' + r.runs + ' runs.';
  };
  UI.pantryText = function (s) { return 'wave ' + s.wave + ' \u00b7 best ' + rec().best; };
})();
