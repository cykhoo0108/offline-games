// Spot the Difference UI: the two pictures (SpotDiffArt.panelSVG), taps, Hint, the clock with
// penalties, pause (hides the pictures), themes in order + codes (?p=park-0123) + Daily (?daily),
// stars, and the save og.spotdiff.v1 (SpotDiff.readSave; a game in progress reopens paused).
// Puzzles: a theme in one look, 8 fixed pictures (SpotDiff.progress); the list is in spotdiff-list.js.
(function () {
  'use strict';
  var KEY = 'og.spotdiff.v1';
  var S = SpotDiff, A = SpotDiffArt;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('sd'), pair = $('pair'), panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), pnStars = $('pn-stars');
  var goBtn = $('go'), goLabel = $('go-label'), againBtn = $('again'), pauseBtn = $('pause'), hintBtn = $('hint');
  var msgEl = $('msg'), live = $('live'), timeEl = $('time'), foundEl = $('found'), levelsEl = $('levels');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var SVGNS = 'http://www.w3.org/2000/svg';
  var TYPE_WORD = { remove: 'gone', move: 'moved', recolour: 'new colour', resize: 'new size', flip: 'flipped' };

  if (window.Stats && !Stats.get(S.STATS.id)) Stats.register(S.STATS);
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var sv = S.blankSave(), lv = null, day = null, found = [], wrong = 0, hints = 0;
  var mode = 'ready';             // ready | playing | paused | win
  var elapsed = 0, runFrom = 0;   // ms (penalties are added to elapsed)
  var tick = 0, panelAt = 0, hintOff = 0, at = 'kitchen-ink', tab = 'ink', lastMiss = 0;

  function now() { return performance.now(); }
  function clock() { return elapsed + (mode === 'playing' && runFrom ? now() - runFrom : 0); }
  function stopClock() { if (runFrom) { elapsed += now() - runFrom; runFrom = 0; } }
  function mmss(ms) { var t = Math.floor(ms / 1000), m = Math.floor(t / 60), s = t % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function today() { return S.dayKey(new Date()); }
  // "Park 5/8" for a puzzle picture, "Park 815" for any other seed (a code).
  function picNo(l) { return S.pictureNo(l); }
  function label(l) { var n = picNo(l); return S.THEMES[l.theme].label + ' ' + (n ? n + '/' + S.PER_PUZZLE : l.seed); }
  function name() { return day ? 'Daily' : label(lv); }
  function starText(n) { var s = ''; for (var i = 1; i <= 3; i++) s += i <= n ? '\u2605' : '<span class="off">\u2605</span>'; return s; }

  // ---- saving ----
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    sv = S.readSave(raw);
    var o = null;
    try { o = JSON.parse(raw); } catch (e) { o = null; }
    // at: the puzzle id; an old save has a theme there (its own-look puzzle)
    if (o && S.parsePid(o.at)) at = o.at;
    else if (o && S.THEMES[o.at]) at = S.pid(o.at);
    tab = o && S.STYLES[o.tab] ? o.tab : S.parsePid(at).look;
  }
  function save() {
    if (lv && mode !== 'win') sv.cur = { code: lv.code, day: day, found: found.slice(), t: Math.round(clock()), wrong: wrong, hints: hints };
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, best: sv.best, next: sv.next, days: sv.days, cur: sv.cur, at: at, tab: tab, paused: mode === 'paused' })); } catch (e) { /* not saved */ }
  }

  // ---- levels ----
  function begin(theme, seed, dayKey, look) {
    lv = S.makeLevel(theme, seed, look); day = dayKey || null; found = []; wrong = 0; hints = 0; elapsed = 0; runFrom = 0;
    if (!day && picNo(lv)) at = S.pid(theme, lv.style);
    draw();
    setMode('ready');
  }
  // A puzzle's picture n (1-8), or its first picture not cleared (picture 1 when all are).
  function playPuzzle(id, n) {
    var p = S.parsePid(id), seeds = S.puzzleSeeds(id);
    if (!p || !seeds) return;
    n = n || S.progress(sv, id).next || 1;
    at = id;
    begin(p.theme, seeds[n - 1], null, p.look);
  }
  // After a clear: the next picture of this puzzle, or the next puzzle not done in the same look.
  function nextPlay() {
    var id = at, pr = S.progress(sv, id);
    if (pr.next) return { id: id, n: pr.next };
    var list = S.puzzlesOf(S.parsePid(id).look), i = list.indexOf(id);
    for (var k = 1; k <= list.length; k++) { var o = list[(i + k) % list.length], q = S.progress(sv, o); if (q.next) return { id: o, n: q.next }; }
    return { id: id, n: 1 };
  }
  function nextLabel() {
    var nx = nextPlay(), p = S.parsePid(nx.id);
    return S.THEMES[p.theme].label + (nx.id === at ? '' : ' \u00b7 ' + S.STYLES[p.look].short) + ' ' + nx.n + '/' + S.PER_PUZZLE;
  }
  function playDaily() {
    var k = today(), d = S.daily(k);
    if (lv && day === k && mode !== 'win') { if (mode === 'paused') setMode('playing'); return; }
    if (sv.cur && sv.cur.day === k && restore(sv.cur)) return;
    begin(d.theme, d.seed, k, d.look);
  }
  function restore(cur) {
    var p = S.parseCode(cur.code);
    if (!p) return false;
    lv = S.makeLevel(p.theme, p.seed, p.look); day = cur.day || null;
    found = cur.found.slice(); wrong = cur.wrong || 0; hints = cur.hints || 0; elapsed = cur.t || 0; runFrom = 0;
    if (!day && picNo(lv)) at = S.pid(p.theme, lv.style);
    draw();
    found.forEach(markFound);
    setMode(found.length || elapsed > 0 ? 'paused' : 'ready');
    return true;
  }

  // ---- drawing ----
  function draw() {
    var t0 = now();
    pair.innerHTML = '<figure>' + A.panelSVG(lv, 'L', 'First picture') + '</figure><figure>' + A.panelSVG(lv, 'R', 'Second picture') + '</figure>';
    pair.dataset.ms = String(Math.round(now() - t0));
    pair.dataset.code = lv.code;
    var st = S.STYLES[lv.style];
    $('style-name').textContent = st.name;
    var n = picNo(lv);
    $('lv').textContent = day ? 'Daily' : (S.THEMES[lv.theme].short || S.THEMES[lv.theme].label) + ' ' + (n || lv.seed);
    $('lv').title = day ? '' : label(lv);
    $('daily-tag').hidden = !day;
    $('pick').setAttribute('aria-label', 'Puzzles: ' + st.name + ', ' + (day ? 'Daily' : label(lv)) + '. Choose a puzzle');
    main.dataset.style = lv.style;
    hud();
  }
  function hud() {
    foundEl.textContent = found.length + '/' + lv.diffs.length;
    timeEl.textContent = mmss(clock());
    pair.dataset.found = String(found.length);
  }
  function markFound(i) {
    Array.prototype.forEach.call(pair.querySelectorAll('.hit[data-i="' + i + '"]'), function (g) { g.classList.add('found'); });
  }

  // ---- flow ----
  function setMode(m) {
    if (mode === 'playing' && m !== 'playing') stopClock();
    mode = m;
    if (m === 'playing' && !runFrom) runFrom = now();
    clearInterval(tick);
    if (m === 'playing') tick = setInterval(hud, 250);
    var showPanel = m !== 'playing';
    panel.hidden = !showPanel;
    panel.classList.toggle('see', m === 'win');
    main.classList.toggle('paused', m === 'paused');
    main.classList.toggle('ready', m === 'ready');
    if (showPanel) panelAt = now();
    pauseBtn.disabled = m !== 'playing' && m !== 'paused';
    pauseBtn.setAttribute('aria-pressed', m === 'paused' ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', m === 'paused' ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = m === 'paused' ? PLAY_ICON : PAUSE_ICON;
    hintBtn.disabled = m !== 'playing';
    againBtn.hidden = true;
    $('pick2').hidden = m !== 'ready';
    pnStars.innerHTML = '';
    var st = S.STYLES[lv.style];
    if (m === 'ready') {
      pnTitle.textContent = name();
      pnText.textContent = (day ? S.THEMES[lv.theme].label + ', ' : '') + st.name + '. Find ' + lv.diffs.length + ' differences. Par ' + mmss(lv.par * 1000) + '.';
      goLabel.textContent = 'Start';
    }
    if (m === 'paused') {
      pnTitle.textContent = 'Paused';
      pnText.textContent = name() + '. Found ' + found.length + ' of ' + lv.diffs.length + ', ' + mmss(clock()) + '.';
      goLabel.textContent = 'Resume';
    }
    if (m === 'playing') msgEl.textContent = msgEl.textContent || 'Tap a difference in either picture.';
    else if (m !== 'win') msgEl.textContent = '';
    if (m !== 'playing') clearHint();
    if (showPanel && m !== 'win' && !levelsEl.contains(document.activeElement)) goBtn.focus({ preventScroll: true });
    live.textContent = showPanel && m !== 'win' ? pnTitle.textContent + '. ' + pnText.textContent : '';
    pair.dataset.mode = m;
    hud();
    save();
  }
  function go() {
    if (mode === 'ready' || mode === 'paused') setMode('playing');
    else if (mode === 'win') { var nx = nextPlay(); playPuzzle(nx.id, nx.n); }
  }
  function pause() { if (mode === 'playing') setMode('paused'); }

  // ---- taps ----
  function svgPoint(svg, e) {
    var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  function tap(e) {
    // The picture under the tap by its box (the target can be the grid itself for a moment after Start).
    var svg = null;
    Array.prototype.forEach.call(pair.querySelectorAll('svg.sc'), function (s) {
      var b = s.getBoundingClientRect();
      if (e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) svg = s;
    });
    if (!svg || !lv) return;
    if (mode === 'ready') return;
    if (mode !== 'playing') return;
    var p = svgPoint(svg, e), i = S.hitTest(lv, p.x, p.y);
    if (i >= 0) {
      if (found.indexOf(i) >= 0) return;   // already found: no cost
      found.push(i);
      markFound(i);
      clearHint();
      if (window.FX) FX.vibrate(15);
      var left = lv.diffs.length - found.length;
      msgEl.textContent = 'Found: ' + TYPE_WORD[lv.diffs[i].type] + '. ' + (left ? left + ' to go.' : '');
      live.textContent = msgEl.textContent;
      hud();
      if (!left) { won(); return; }
      save();
      return;
    }
    var t = now();
    if (t - lastMiss < 250) return;   // a double tap costs once
    lastMiss = t;
    wrong++;
    elapsed += S.WRONG_MS;
    missMark(svg, p);
    if (window.FX) FX.vibrate(30);
    msgEl.textContent = 'Nothing changed there. +5 s';
    hud(); save();
  }
  function missMark(svg, p) {
    var g = svg.querySelector('.marks'), m = document.createElementNS(SVGNS, 'path'), r = 9;
    m.setAttribute('class', 'miss');
    m.setAttribute('d', 'M' + (p.x - r) + ' ' + (p.y - r) + 'L' + (p.x + r) + ' ' + (p.y + r) + 'M' + (p.x + r) + ' ' + (p.y - r) + 'L' + (p.x - r) + ' ' + (p.y + r));
    g.appendChild(m);
    setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, mq.matches ? 600 : 900);
  }
  // Hint: a big dashed ring round a part of the picture with the first difference not found yet.
  function hint() {
    if (mode !== 'playing') return;
    var i = -1;
    for (var k = 0; k < lv.diffs.length; k++) if (found.indexOf(k) < 0) { i = k; break; }
    if (i < 0) return;
    hints++;
    elapsed += S.HINT_MS;
    var r = lv.diffs[i].rings[0], big = Math.max(r.rx, r.ry), R = big * 1.7 + 22;
    var a = ((lv.seed * 7 + i * 131) % 360) * Math.PI / 180, off = (R - big) * 0.55;
    var cx = Math.max(R * 0.5, Math.min(S.W - R * 0.5, r.cx + Math.cos(a) * off)), cy = Math.max(R * 0.5, Math.min(S.H - R * 0.5, r.cy + Math.sin(a) * off));
    clearHint();
    Array.prototype.forEach.call(pair.querySelectorAll('svg.sc .marks'), function (g) {
      var c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('class', 'hintc'); c.setAttribute('cx', cx.toFixed(1)); c.setAttribute('cy', cy.toFixed(1)); c.setAttribute('r', R.toFixed(1));
      g.appendChild(c);
    });
    hintOff = setTimeout(clearHint, 3000);
    msgEl.textContent = 'Look inside the blue ring. +20 s';
    live.textContent = msgEl.textContent;
    hud(); save();
  }
  function clearHint() {
    clearTimeout(hintOff);
    Array.prototype.forEach.call(pair.querySelectorAll('.hintc'), function (c) { c.parentNode.removeChild(c); });
  }

  function won() {
    stopClock();
    var ms = Math.round(elapsed), s = S.clear(sv, lv, ms, day);
    sv.cur = null;
    Stats.record('spotdiff', { result: 'win', level: day ? 'daily' : lv.style, timeMs: ms, daily: !!day,
      extra: { found: lv.diffs.length, wrong: wrong, hints: hints, daily: day ? 1 : 0, stars: s } });
    mode = 'win';
    save();
    buildThemes();
    setTimeout(function () {
      if (mode !== 'win') return;
      setMode('win');
      if (window.FX) {
        var b = pair.getBoundingClientRect();
        FX.burst({ x: b.left + b.width / 2, y: b.top + b.height / 2 }, 12, 0.8);
        if (s === 3) FX.confetti(50);
        FX.vibrate(30);
      }
      var pr = !day && picNo(lv) ? S.progress(sv, at) : null;
      pnTitle.textContent = day ? 'Daily cleared' : pr && !pr.next ? SpotDiffList.title(at) + ' done' : label(lv) + ' cleared';
      pnStars.innerHTML = starText(s);
      pnStars.setAttribute('aria-label', s + (s === 1 ? ' star' : ' stars'));
      pnText.textContent = mmss(ms) + '. Par ' + mmss(lv.par * 1000) + '.' + (wrong ? ' Wrong taps: ' + wrong + '.' : '') + (hints ? ' Hints: ' + hints + '.' : '');
      goLabel.textContent = 'Next: ' + nextLabel();
      againBtn.textContent = 'Play again'; againBtn.hidden = false;
      msgEl.textContent = '';
      live.textContent = pnTitle.textContent + '. ' + s + ' stars. ' + pnText.textContent;
      goBtn.focus({ preventScroll: true });
    }, mq.matches ? 150 : 650);
  }

  // ---- theme list and daily ----
  function buildThemes() {
    SpotDiffList.build($('themes'), { sv: sv, tab: tab, cur: at, curPic: lv && !day && S.pid(lv.theme, lv.style) === at ? picNo(lv) : 0,
      onTab: function (lk) {
        tab = lk; save(); buildThemes();
        var b = $('themes').querySelector('.lk-chip[data-look="' + lk + '"]');
        if (b) b.focus({ preventScroll: true });
      },
      onPuzzle: function (id) { leave(); playPuzzle(id); picked(); },
      onPicture: function (id, n) { leave(); playPuzzle(id, n); picked(); } });
    var done = 0;
    S.LOOK_LIST.forEach(function (lk) { S.puzzlesOf(lk).forEach(function (id) { if (S.progress(sv, id).done === S.PER_PUZZLE) done++; }); });
    $('levels-sum').textContent = done + ' of ' + S.LOOK_LIST.length * S.THEME_LIST.length + ' puzzles done';
    var d = sv.days[today()];
    $('daily-day').textContent = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    $('daily-done').innerHTML = d ? starText(d) : '';
  }
  function picked() { buildThemes(); sheet(false); $('wrap').scrollIntoView({ block: 'nearest' }); goBtn.focus({ preventScroll: true }); }
  // The Puzzles sheet: opens from the name box at the top (or Pick a puzzle), over the pictures, so nothing moves.
  // Opening it pauses a game in play (it covers the pictures). Esc, the X or a tap outside closes it.
  function sheetOpen() { return !levelsEl.hidden; }
  function sheet(on, back) {
    if (on === sheetOpen()) return;
    if (on) { pause(); buildThemes(); }
    levelsEl.hidden = !on;
    $('pick').setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) { var c = levelsEl.querySelector('.lk-chip.on') || levelsEl.querySelector('button'); if (c) c.focus({ preventScroll: true }); levelsEl.scrollTop = 0; }
    else if (back && levelsEl.contains(document.activeElement)) back.focus({ preventScroll: true });
  }
  $('pick').addEventListener('click', function () { sheet(!sheetOpen(), $('pick')); });
  $('pick2').addEventListener('click', function () { sheet(true); });
  $('levels-x').addEventListener('click', function () { sheet(false, $('pick')); });
  document.addEventListener('pointerdown', function (e) {
    if (sheetOpen() && !e.target.closest('#levels, #pick, #pick2')) sheet(false);
  });
  function leave() { if (mode === 'playing') stopClock(); save(); }
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var p = S.parseCode($('code-in').value);
    if (!p) { $('code-msg').textContent = 'A code is a theme and a number, such as park-0123 (park-0123-fl: another look).'; return; }
    $('code-msg').textContent = '';
    $('code-in').value = p.code;
    begin(p.theme, p.seed, null, p.look);
    picked();
  });

  // ---- input ----
  pair.addEventListener('click', tap);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, a = document.activeElement;
    if (sheetOpen()) { if (k === 'Escape') { e.preventDefault(); sheet(false, $('pick')); } return; }
    if (a && a.closest && a.closest('select, input')) return;
    if (k === 'p' || k === 'P' || k === 'Escape') {
      e.preventDefault();
      if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing');
      return;
    }
    if (k === 'h' || k === 'H') { e.preventDefault(); hint(); }
  });
  goBtn.addEventListener('click', function () {
    if (mode === 'win' && now() - panelAt < 300) return;
    go(); buildThemes();
  });
  againBtn.addEventListener('click', function () { if (mode === 'win') { begin(lv.theme, lv.seed, day); buildThemes(); } });
  pauseBtn.addEventListener('click', function () { if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing'); });
  hintBtn.addEventListener('click', hint);
  $('daily').addEventListener('click', function () { playDaily(); buildThemes(); goBtn.focus({ preventScroll: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { pause(); save(); } });
  window.addEventListener('pagehide', function () { pause(); save(); });
  document.addEventListener('og:exit', function () { pause(); save(); });
  if (mq.addEventListener) mq.addEventListener('change', function () { main.classList.toggle('reduce', mq.matches); });
  main.classList.toggle('reduce', mq.matches);

  // Read-only view for the browser test.
  S.ui = { get mode() { return mode; }, get lv() { return lv; }, get found() { return found.slice(); }, get wrong() { return wrong; },
    get hints() { return hints; }, get day() { return day; }, get ms() { return Math.round(clock()); } };

  // ---- start ----
  load();
  var q = location.search, pm = /[?&]p=([^&]+)/.exec(q), pc = pm ? S.parseCode(decodeURIComponent(pm[1])) : null;
  // ?daily: js/app.js clicks the Daily button once the page is up.
  if (/[?&]daily\b/.test(q)) playDaily();
  else if (pc && !(sv.cur && sv.cur.code === pc.code && !sv.cur.day && restore(sv.cur))) begin(pc.theme, pc.seed, null, pc.look);
  else if (!pc && !(sv.cur && restore(sv.cur))) playPuzzle(at);
  buildThemes();
})();
