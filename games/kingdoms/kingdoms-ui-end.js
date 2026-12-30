// Kingdoms screens, part 3 of 3: the end, the cover, the computer's turn (vs Computer), pause and privacy, and the start.
(function () {
  'use strict';
  var priv = window.KingdomsUI;   // names shared between the screen parts (CODE-STRUCTURE.md)
  var kg = priv.st;
  var $ = priv.$, HOLD_MS = priv.HOLD_MS, K = priv.K, P = priv.P, Ps = priv.Ps, wins = priv.wins, T = priv.T, after = priv.after, band = priv.band,
      bandText = priv.bandText, centerOn = priv.centerOn, clampView = priv.clampView, closeTechs = priv.closeTechs,
      colors = priv.colors, cover = priv.cover, draw = priv.draw, drawMini = priv.drawMini, esc = priv.esc,
      keepInView = priv.keepInView, load = priv.load, mk = priv.mk, pauseBtn = priv.pauseBtn, point = priv.point,
      redraw = priv.redraw, revealBtn = priv.revealBtn, rvLabel = priv.rvLabel, save = priv.save,
      showNew = priv.showNew, size = priv.size, stage = priv.stage, startTurn = priv.startTurn, view = priv.view,
      zoomButtons = priv.zoomButtons;
  priv.finish = finish; priv.record = record; priv.showCover = showCover; priv.showOver = showOver; priv.cpuTurn = cpuTurn;
  var nm = priv.nm, moving = priv.moving;
  // ---------- the end ----------
  function finish() {
    if (kg.rec || kg.st.phase !== 'over') return;
    kg.rec = true; kg.st.recorded = true;
    var w = kg.st.winner, empire = w >= 0 ? kg.st.best[w] : Math.max(kg.st.best[0], kg.st.best[1]);
    var r = { result: 'end', level: kg.st.cfg.size, score: empire,
      extra: { p1: w === 0 ? 1 : 0, p2: w === 1 ? 1 : 0, draws: w < 0 ? 1 : 0, turns: kg.st.round, capital: kg.st.reason === 'capital' ? 1 : 0 } };
    if (kg.st.cpu) {      // vs Computer: a win or a loss for you, counted apart from the Player 1 / 2 wins
      var lv = kg.st.cpu === 'easy' ? 'cpuEasy' : 'cpuNormal', ex = { turns: kg.st.round, capital: w === 0 && kg.st.reason === 'capital' ? 1 : 0 };
      ex[lv] = 1; ex[lv + 'Win'] = w === 0 ? 1 : 0;
      r = { result: w === 0 ? 'win' : w === 1 ? 'loss' : 'end', level: kg.st.cfg.size, score: kg.st.best[0], extra: ex };
    }
    if (window.Stats) Stats.record('kingdoms', r);
    save();
  }
  function showOver(fresh) {
    kg.screen = 'over'; kg.viewer = -1; kg.sel = null; kg.aim = -1; kg.vis = null; priv.backOn();
    var w = kg.st.winner, a = K.score(kg.st, 0), b = K.score(kg.st, 1);
    var why = kg.st.reason === 'capital' ? 'Took ' + Ps(1 - w, true) + ' capital on turn ' + kg.st.round + '.'
      : kg.st.reason === 'cities' ? 'Took all of ' + Ps(1 - w, true) + ' cities on turn ' + kg.st.round + '.'
      : kg.st.reason === 'resign' ? P(1 - w) + ' resigned on turn ' + kg.st.round + '.'
      : 'Score after ' + kg.st.round + ' turns: ' + a + ' to ' + b + '.';
    band.hidden = false; band.className = 'band p' + (w < 0 ? 'n' : w);
    bandText.innerHTML = (w >= 0 ? mk(w) : '') + '<span>' + (w < 0 ? 'A draw' : wins(w)) + '</span>';
    pauseBtn.hidden = true;
    stage.innerHTML = '<div class="win p' + (w < 0 ? 'n' : w) + '" id="win">' + (w >= 0 ? mk(w, 'mk-big') : '') + '<h2>' + (w < 0 ? 'A draw' : wins(w)) + '</h2><p>' + esc(why) + '</p></div>' +
      '<table class="scores"><thead><tr><th></th><th>Cities</th><th>Techs</th><th>Units</th><th>Score</th></tr></thead><tbody>' +
      [0, 1].map(function (p) { return '<tr><th>' + mk(p) + P(p) + '</th><td>' + K.citiesOf(kg.st, p).length + '</td><td>' + kg.st.players[p].techs.length + '</td><td>' + K.unitsOf(kg.st, p).length + '</td><td><b>' + K.score(kg.st, p) + '</b></td></tr>'; }).join('') +
      '</tbody></table>' +
      '<p class="cap-line">The whole map, no fog:</p>' +
      '<div class="mapbox over" id="mapbox"><canvas id="map" class="map" aria-label="The whole map"></canvas><canvas id="mini" class="mini" hidden></canvas><span class="fx-spot" id="fx-spot"></span></div>' +
      '<div class="act"><button class="btn primary" type="button" data-act="rematch" id="again">New game</button><span class="code muted">Map ' + esc(kg.st.code) + '</span></div>' + record();
    kg.box = $('mapbox'); kg.canvas = $('map'); kg.ctx = kg.canvas.getContext('2d'); kg.mini = $('mini'); kg.mctx = null; kg.fxSpot = $('fx-spot');
    kg.COL = colors(); kg.sprites = {};
    view.z = 0.01; size();
    if (fresh && window.FX) { FX.confetti(); FX.vibrate(30); var m0 = $('win').querySelector('.mk'); if (m0) FX.pop(m0, 0.2); }
    $('again').focus({ preventScroll: true });
  }
  function record() {
    if (!window.Stats) return '';
    var s = Stats.summary('kingdoms'), sm = s.sums || {}, best = null;
    for (var k in s.best) if (s.best[k].score != null && (best == null || s.best[k].score > best)) best = s.best[k].score;
    return '<dl class="record"><div><dt>Games</dt><dd>' + s.played + '</dd></div>' +
      '<div><dt>' + mk(0) + 'Player 1 wins</dt><dd>' + (sm.p1 || 0) + '</dd></div>' +
      '<div><dt>' + mk(1) + 'Player 2 wins</dt><dd>' + (sm.p2 || 0) + '</dd></div>' +
      '<div><dt>Average turns</dt><dd>' + (s.played ? Math.round((sm.turns || 0) / s.played) : '\u2013') + '</dd></div>' +
      '<div><dt>Biggest empire, cities</dt><dd>' + (best == null ? '\u2013' : best) + '</dd></div></dl>';
  }

  // ---------- cover ----------
  function showCover(p, kind, text) {
    stopCpu();
    kg.screen = 'cover';
    kg.cv = { p: p, kind: kind };
    closeTechsQuiet();
    stage.innerHTML = '';                       // no map in the page while covered
    kg.box = kg.canvas = kg.ctx = kg.mini = kg.mctx = kg.fxSpot = null; kg.vis = null;
    if (window.FX) document.querySelectorAll('.fx-badge').forEach(function (b) { b.remove(); });
    cover.className = 'cover p' + p;
    cover.dataset.p = String(p);
    cover.querySelector('.mk-big').outerHTML = mk(p, 'mk-big');
    $('cv-title').textContent = kind === 'pause' ? 'Paused' : 'Pass the phone to ' + P(p);
    $('cv-text').textContent = (text ? text + ' ' : '') + Ps(p) + ' turn ' + kg.st.round + '. The map is hidden.';
    rvLabel.textContent = 'I\u2019m ' + P(p) + ', show my map';
    if (kg.st.cpu) {      // vs Computer: only Pause, Exit or a hidden page bring the cover up
      $('cv-text').textContent = (kg.st.turn ? 'The computer\u2019s' : 'Your') + ' turn ' + kg.st.round + '. The map is hidden.';
      rvLabel.textContent = 'Show the map';
    }
    revealBtn.classList.remove('armed', 'holding');
    $('cv-hint').textContent = 'Press and hold, or tap twice.';
    document.body.classList.add('covered');
    cover.hidden = false;
    kg.shown = true;
    save();
    revealBtn.focus({ preventScroll: true });
  }
  function closeTechsQuiet() { var sh = $('techs'); if (sh) sh.hidden = true; }
  function hideCover() { cover.hidden = true; document.body.classList.remove('covered'); kg.shown = false; kg.cv = null; }
  function reveal() {
    if (!kg.cv) return;
    var p = kg.cv.p, wasPass = kg.cv.kind === 'pass';
    hideCover();
    if (kg.st.phase === 'over') { showOver(false); return; }
    var keep = !wasPass && p === kg.viewer ? { z: view.z, ox: view.ox, oy: view.oy } : null;
    startTurn(p, false, wasPass);
    if (keep) { view.z = keep.z; view.ox = keep.ox; view.oy = keep.oy; clampView(); redraw(); drawMini(); zoomButtons(); }
    window.scrollTo(0, 0);
    if (kg.st.cpu && kg.st.turn === 1) cpuTurn();      // paused in the computer's turn: it plays on
  }
  var holdT = 0, armT = 0;
  revealBtn.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    revealBtn.classList.add('holding');
    clearTimeout(holdT);
    holdT = setTimeout(function () { revealBtn.classList.remove('holding'); reveal(); }, HOLD_MS);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) {
    revealBtn.addEventListener(t, function () { clearTimeout(holdT); revealBtn.classList.remove('holding'); });
  });
  revealBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  revealBtn.addEventListener('click', function () {
    if (!kg.shown) return;
    if (revealBtn.classList.contains('armed')) { clearTimeout(armT); reveal(); return; }
    revealBtn.classList.add('armed');
    $('cv-hint').textContent = kg.st.cpu ? 'Tap again to show the map.' : 'Tap again to show ' + Ps(kg.cv.p) + ' map.';
    clearTimeout(armT);
    armT = setTimeout(function () { revealBtn.classList.remove('armed'); if (kg.shown) $('cv-hint').textContent = 'Press and hold, or tap twice.'; }, 2500);
  });

  // ---------- vs Computer: its turn, step by step on your screen ----------
  // The rules for its moves are in kingdoms-ai.js. What you can see plays with a short pause
  // (CPU_MS); what happens in the fog, and techs and rewards, play at once. Input is locked
  // (kg.busy) until it hands back. Pause, Exit or a hidden page stop it; it plays on after the cover.
  var CPU_MS = 420, cpuT = 0, cpuRun = 0;
  function stopCpu() { clearTimeout(cpuT); cpuRun++; if (kg.busy) { kg.busy = false; lockLower(false); } }
  function lockLower(on) { stage.querySelectorAll('.lower .btn').forEach(function (b) { b.disabled = on; }); }
  function cpuNote(st, a, r, name) {
    if (a.k === 'move') return 'The computer moved a ' + name + '.';
    if (a.k === 'attack') return r.killed ? 'The computer defeated your ' + name + ' at ' + nm(a.at) + '.' :
      'The computer attacked your ' + name + ' at ' + nm(a.at) + ': \u2212' + r.hit + (r.back ? '. Yours struck back: \u2212' + r.back : '') + '.';
    if (a.k === 'capture') return 'The computer took ' + (r.village ? 'the village of ' : '') + r.city.name + '.';
    if (a.k === 'train') return 'The computer trained a ' + K.UNITS[a.type].name + ' in ' + K.cityAt(st, a.at).name + '.';
    if (a.k === 'harvest') return 'The computer gathered food for ' + r.city.name + '.';
    return '';
  }
  function cpuTurn() {
    var st = kg.st, AI = window.KingdomsAI;
    if (!st || !st.cpu || st.phase !== 'play' || st.turn !== 1 || !AI || kg.screen !== 'play') return;
    var run = ++cpuRun, rnd = K.mulberry32((st.seed * 977 + st.round * 31 + 5) >>> 0), ctx = {};
    kg.busy = true; kg.sel = null; kg.aim = -1; kg.undoSnap = null; kg.cur = -1;
    priv.setBand(1, 'The computer is playing\u2026');
    kg.note = 'The computer is playing its turn.'; kg.noteCls = '';
    after(); lockLower(true);
    var step = function () {
      if (run !== cpuRun || kg.screen !== 'play' || kg.st !== st) return;
      for (var guard = 0; guard < 300 && st.phase === 'play' && st.turn === 1; guard++) {
        var a = AI.next(st, st.cpu, rnd, ctx), v0 = K.visible(st, 0);
        if (a.k === 'end') { if (!AI.apply(st, a).ok) continue; break; }
        var u = a.id != null ? K.unitById(st, a.id) : null, from = u ? u.at : -1;
        var d = a.k === 'attack' ? K.unitAt(st, a.at) : null, name = d ? K.UNITS[d.type].name : u ? K.stats(st, u).name : '';
        var r = AI.apply(st, a);
        if (!r.ok) continue;
        var v1 = K.visible(st, 0), at = a.k === 'move' ? a.to : a.k === 'attack' || a.k === 'harvest' || a.k === 'train' ? a.at : from;
        var seen = at >= 0 && (v0[at] || v1[at] || (from >= 0 && v0[from]));
        if (!seen) continue;
        if (a.k === 'move' && moving()) kg.anim = { id: a.id, from: from, to: a.to, t0: performance.now(), dur: 220 };
        kg.note = cpuNote(st, a, r, name); kg.noteCls = a.k === 'attack' || a.k === 'capture' ? 'bad' : '';
        priv.refreshVis(); save(); keepInView(at); after(); lockLower(true);
        priv.say(kg.note);
        if (st.phase !== 'play') break;
        cpuT = setTimeout(step, CPU_MS);
        return;
      }
      if (st.phase === 'play' && st.turn === 1) { cpuT = setTimeout(step, CPU_MS); return; }
      kg.busy = false; kg.anim = null;
      priv.refreshVis(); save();
      if (st.phase === 'over') { finish(); showOver(true); return; }
      startTurn(0, false, true);
    };
    cpuT = setTimeout(step, CPU_MS);
  }

  // ---------- pause and privacy ----------
  function pause() { if (kg.screen === 'play') showCover(kg.viewer, 'pause'); }
  pauseBtn.addEventListener('click', pause);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || kg.screen !== 'play') return;
    var inField = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (inField) return;
    if (e.key === 'Escape') {
      if (document.activeElement && document.activeElement.closest('details[open]')) return;
      var sh = $('techs');
      if (sh && !sh.hidden) { e.preventDefault(); closeTechs(); return; }
      if (kg.sel || kg.aim >= 0) { e.preventDefault(); kg.sel = null; kg.aim = -1; after(); return; }
      e.preventDefault(); pause(); return;
    }
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); pause(); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  window.addEventListener('pagehide', function () { pause(); save(); });
  document.addEventListener('og:exit', function () { pause(); save(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) pause(); });

  // For the browser tests: where a square is on the screen (after scrolling it into view).
  window.TKView = {
    point: function (i) {
      if (!kg.box) return null;
      keepInView(i); draw();
      var p = point(i);
      if (document.elementFromPoint(p.x, p.y) !== kg.canvas) { centerOn(i, false); draw(); p = point(i); }
      return p;
    },
    center: function (i) { if (!kg.box) return null; centerOn(i, false); draw(); return point(i); },
    view: function () { return { z: view.z, ox: view.ox, oy: view.oy, T: T(), W: kg.W, H: kg.H }; },
    // ms per frame for n frames of panning (draw + mini-map), for the performance check
    bench: function (n) {
      if (!kg.box) return null;
      var t0 = performance.now();
      for (var k = 0; k < n; k++) { view.ox += (k % 20 < 10 ? 3 : -3); view.oy += (k % 14 < 7 ? 2 : -2); clampView(); draw(); drawMini(); }
      return (performance.now() - t0) / n;
    },
    screen: function () { return kg.screen; },
    busy: function () { return !!kg.busy; }
  };

  // ---------- start ----------
  kg.COL = colors();
  if (!load()) showNew();
  else if (kg.st.phase === 'over') { if (!kg.rec) finish(); showOver(false); }
  else { kg.viewer = kg.st.cpu ? 0 : kg.st.turn; showCover(kg.viewer, 'pause'); }
})();
