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
      return '<section class="ptw wc-pt pantry locked" data-w="7" style="--i:' + k + '" tabindex="0" role="button" aria-label="Pantry Raid, locked. ' + esc(g.line) + '">' +
        '<span class="ptart" aria-hidden="true">' + art() + '</span><span class="lockb" aria-hidden="true">' + LOCK + '</span>' +
        '<div class="wb">' + head + '<div class="lockl wst off"><b>' + esc(g.ready ? 'Ready in your Passport Collection' : 'Roof stages won') + '</b><span class="nn">' + g.have + '/' + g.need + '</span><span class="pbar"><i data-to="' + (g.need ? g.have / g.need : 0) + '"></i></span></div>' +
        '<p class="ptline">' + esc(g.line) + '</p>' + tags + '</div></section>';
    }
    return '<section class="ptw wc-pt pantry" data-w="7" style="--i:' + k + '" tabindex="0" role="button" aria-label="Pantry Raid. Best: wave ' + r.best + ', ' + r.runs + (r.runs === 1 ? ' run' : ' runs') + '. Play.">' +
      '<span class="ptart" aria-hidden="true">' + art() + '</span><div class="wb">' + head +
      '<div class="wst ptbest"><span>Best</span> <b>' + (r.best ? 'wave ' + r.best : '\u2014') + '</b> <small>' + r.runs + (r.runs === 1 ? ' run' : ' runs') + '</small></div>' +
      tags + '<div class="ptjr">' + UI.pantryJarRow() + '</div><p class="cnext">Your tree counts. 5 challenges, a jar each.</p></div></section>';
  };
  UI.pantryDot = function () { return '<i data-w="7"' + (isOpen() ? '' : ' class="off"') + '>\u221e</i>'; };
  UI.pantryBind = function (body, carTo) {
    var c = body.querySelector('.wcar .ptw'); if (!c) return;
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
    var C = res.ch && BP.pchOf(res.ch);
    if (!C) return;
    var x = r.ch[C.id] || { best: res.best, runs: 1 };
    mapsEl.innerHTML = '<div class="crbox" role="group" aria-label="' + esc(C.name) + '">' +
      '<p><span>' + esc(C.name) + ' \u00b7 waves held</span><b>' + res.held + '</b></p>' +
      '<p class="' + (res.newBest ? 'sl' : '') + '"><span>' + (res.newBest ? 'New best!' : 'Best') + '</span><b>' + x.best + '</b></p>' +
      '<p class="tot"><span>Goal</span><b>' + C.goal + ' waves</b></p></div>' +
      '<div class="ptwon">' + jar(C, res.hasJar, 40) + '<p>' + (res.jar ? 'Goal held! This jar is yours.' : res.hasJar ? 'You have this jar.' : 'Hold ' + C.goal + ' waves to win this jar.') + '</p></div>';
    mapsEl.dataset.say = C.name + '. ' + res.held + ' waves held. Best: ' + x.best + '. Goal: ' + C.goal + '. ' + (res.jar ? 'Goal held: the jar is yours.' : res.hasJar ? 'Jar already won.' : 'No jar yet.');
  };
  UI.pantryText = function (s) {
    var C = s.pch && BP.pchOf(s.pch);
    if (!C) return 'wave ' + s.wave + ' \u00b7 best ' + rec().best;
    var x = rec().ch[C.id] || { best: 0 };
    return C.name + ': ' + C.rule.toLowerCase() + (s.cap ? ' (' + BP.towerCount(s) + '/' + s.cap + ')' : '') + ' \u00b7 wave ' + s.wave + ' \u00b7 goal ' + C.goal + ' \u00b7 best ' + x.best;
  };

  // ---- v1.255.0 the challenges (logic/pantry.js; design new-ideas/pantry-raid): the Run list on the Pantry loadout,
  // the jars (a look: filled once a goal is held) on the card and the list, the goal line on the end panel.
  UI.ptCh = '';
  function jar(c, on, w) {
    w = w || 30; var h = Math.round(w * 34 / 30), d = on ? '' : ' stroke-dasharray="3 2"', f = on ? c.jar : 'none', lid = on ? '#d9534f' : 'none';
    return '<svg class="ptj' + (on ? ' on' : '') + '" width="' + w + '" height="' + h + '" viewBox="0 0 30 34" aria-hidden="true"><rect x="4" y="9" width="22" height="22" rx="5" fill="' + f + '" stroke="#5a4630" stroke-width="1.6"' + d + '/><rect x="3" y="3" width="24" height="7" rx="2" fill="' + lid + '" stroke="#5a4630" stroke-width="1.4"' + d + '/></svg>';
  }
  function jars(r) { return '<div class="ptjars" aria-hidden="true">' + BP.PANTRY_CH.map(function (c) { return jar(c, !!(r.ch[c.id] && r.ch[c.id].jar), 18); }).join('') + '</div>'; }
  UI.pantryJarRow = function () { var r = rec(); return jars(r) + '<small class="ptjn">Jars ' + BP.pantryJars(r) + ' of ' + BP.PANTRY_CH.length + '</small>'; };
  UI.kitMax = function () { return UI.kitFor === MAP ? BP.pchKit(UI.ptCh) : BP.KIT; };
  UI.ptRuns = function (m) {
    if (m !== MAP) return '';
    var r = rec(), row = function (id, ic, name, rule, g1, g2, say) {
      var on = UI.ptCh === id;
      return '<button class="btn run" type="button" role="radio" data-ch="' + id + '" aria-checked="' + on + '" aria-label="' + esc(say) + '">' + ic +
        '<span class="rt"><b>' + name + '</b><span>' + esc(rule) + '</span></span><span class="rg">' + g1 + '<b>' + g2 + '</b></span></button>';
    };
    return '<p class="kith">Pick a run <small>jars ' + BP.pantryJars(r) + ' of ' + BP.PANTRY_CH.length + '</small></p><div class="ptruns" role="radiogroup" aria-label="Pick a run">' +
      row('', '<span class="ptinf" aria-hidden="true">\u221e</span>', 'Raid', 'Endless waves', 'Best', r.best ? 'wave ' + r.best : '\u2014', 'Raid, endless waves. Best: wave ' + r.best + '.') +
      BP.PANTRY_CH.map(function (c, i) {
        var x = r.ch[c.id] || { best: 0, jar: 0 };
        return row(c.id, jar(c, !!x.jar), '<span class="ptn">' + (i + 1) + '</span>' + esc(c.name), c.rule, 'Goal ' + c.goal, 'best ' + (x.best || '\u2014'),
          'Challenge ' + (i + 1) + ', ' + c.name + '. ' + c.rule + '. Goal: hold ' + c.goal + ' waves. Best: ' + x.best + '.' + (x.jar ? ' Jar won.' : ''));
      }).join('') + '</div><p class="ptnote2">Hold the goal to win its jar, a look for your Pantry card. No Crumbs, no power.</p>';
  };
  // A tap on a run: the pick, and the tower pick trimmed to its kit (One Jar: 1; the full pick comes back after).
  UI.ptWire = function (el, redraw) {
    el.querySelectorAll('.ptruns .run').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.ch, k = BP.pchKit(id);
        if (k < BP.KIT && UI.kitPick.length > k) { UI.ptFull = UI.kitPick.slice(); UI.kitPick = UI.kitPick.slice(0, k); }
        else if (k >= BP.KIT && UI.ptFull) { UI.kitPick = UI.ptFull; UI.ptFull = null; }
        UI.ptCh = id; redraw();
        var f = el.querySelector('.ptruns .run[data-ch="' + id + '"]'); if (f) f.focus({ preventScroll: true });
        var C = BP.pchOf(id);
        if (UI.tell) UI.tell(C ? C.name + ': ' + C.rule + '. Goal: ' + C.goal + ' waves.' + (C.kit ? ' Pick ' + C.kit + (C.kit === 1 ? ' tower.' : ' towers.') : '') : 'Raid: endless waves.');
      };
      b.onkeydown = function (e) {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var n = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? b.nextElementSibling : b.previousElementSibling;
        if (n) { e.preventDefault(); n.click(); }
      };
    });
  };
  UI.ptStartText = function () { var C = UI.kitFor === MAP && BP.pchOf(UI.ptCh); return C ? 'Start \u00b7 ' + C.name : 'Start'; };
})();
