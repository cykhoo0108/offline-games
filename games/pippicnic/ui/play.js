// Picnic screen (v4): the board canvas, the active slots, the column queue tray, Retry / Hint, the level row, the win
// and stuck cards, and the save (logic/progress.js: og.pippicnic.v3, old v2/v1 saves moved over once). A tap made
// while ants walk acts at once: the rules run, the tile takes its slot and its ants join the live run (PicnicFx
// Ants.add). No Undo: Retry starts the level again. Effects off or reduced motion: a tap eats at once, no ants walk.
// The 1x/2x button changes only the walk's speed. A win/loss hurries the last walk into a short finish.
// The Worlds screen is ui/worlds.js; it calls PicnicUI.start(id).
(function () {
  'use strict';
  var P = window.Picnic, R = window.PicnicProgress, Art = window.PicnicArt, PF = window.PicnicFx,
    T = window.PicnicTray, LEVELS = window.PicnicLevels;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('board'), g = canvas.getContext('2d'), wrap = $('wrap');
  var msgEl = $('msg'), slotsEl = $('slots'), trayEl = $('tray'), live = $('live');
  var boardLive = $('board-live'), slotLive = $('slot-live');
  var panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), pnNext = $('pn-next'), pnAgain = $('pn-again');

  var STATS = {
    id: 'pippicnic', name: 'Pip Picnic', href: 'games/pippicnic/',
    fields: [{ id: 'played', label: 'Levels cleared' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Highest level cleared' }],
    sums: [{ key: 'taps', label: 'Tiles placed' }]
  };
  if (window.Stats && !Stats.get(STATS.id)) Stats.register(STATS);

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function calm() { return mq.matches || (window.FX && FX.on && !FX.on()); }
  T.calm = calm;
  function sfx(n) { if (window.SFX) SFX.play(n); }

  // ---- save ----
  var sv = R.load(localStorage, LEVELS);
  sv.speed = sv.speed === 2 ? 2 : 1;
  var speedBtn = $('speed');
  function paintSpeed() {
    speedBtn.textContent = sv.speed + '\u00d7';
    speedBtn.setAttribute('aria-pressed', String(sv.speed === 2));
    speedBtn.setAttribute('aria-label', 'Ant speed ' + sv.speed + 'x. Tap for ' + (sv.speed === 2 ? '1x' : '2x') + '.');
    speedBtn.title = 'Ant speed: 1x or 2x';
  }
  function setSpeed(n) {
    sv.speed = n === 2 ? 2 : 1;
    if (anim) anim.ants.speed = sv.speed;
    paintSpeed(); save();
  }
  paintSpeed();
  function save() {
    if (lv) {
      if (lv.gen) sv.gen = { kind: lv.gen.kind, seed: lv.gen.seed, date: lv.gen.date, moves: st.moves.slice(), hints: hints };
      else { sv.cur = lv.id; sv.moves = st.moves.slice(); sv.hints = hints; sv.gen = null; }
    }
    try { localStorage.setItem(R.KEY, JSON.stringify(sv)); } catch (e) { /* not saved */ }
  }

  var lv = null, st = null, view = null, crumbs = new PF.Crumbs(), hints = 0;
  // While ants walk: { ants (one run, later picks merged in), cells (shown board before the run's first pick),
  // slots (shown) }. st is always the truth; the run ends with the shown board equal to st.cells.
  var anim = null;
  var hintCell = null, mode = 'play', marks = null;   // play | stuck | won

  // ---- level ----
  function begin(level, moves, h) {
    lv = level;
    st = P.start(lv); anim = null; hintCell = null; mode = 'play'; marks = null; crumbs.list = []; hints = h || 0;
    (moves || []).forEach(function (k) { var r = P.pick(st, k); if (r.ok) st = r.state; });
    paintMode();
    paintStars();
    panel.hidden = true;
    paintTray(); paintSlots(); size();
    after(null, true);
    announceBoard(false); announceSlots();
    save();
  }
  function start(id, moves, h) {
    begin(LEVELS[Math.max(0, Math.min(LEVELS.length - 1, id - 1))], moves, h);
  }
  // Random and daily: the same generator the logic tests check. Campaign levels and stars stay untouched.
  function startGenerated(kind, seed, moves, h, date) {
    var D = window.PicnicGenerate, L = kind === 'daily'
      ? D.generate(seed, LEVELS, 'daily', { date: date })
      : D.generate(seed, LEVELS, 'random');
    if (!L) { say('Could not deal a winnable picnic. Try again.'); return false; }
    begin(L, moves, h);
    return true;
  }
  function startRandom() { return startGenerated('random', window.PicnicGenerate.randomSeed()); }
  function startDaily(date) {
    var D = window.PicnicGenerate, day = date || new Date(), key = D.dateKey(day), seed = D.dailySeed(day);
    // Reopening today's daily returns to the saved taps instead of wiping them.
    var g = sv.gen;
    var resume = g && g.kind === 'daily' && g.seed === seed && g.date === key ? g : null;
    if (lv && lv.gen && lv.gen.kind === 'daily' && lv.gen.seed === seed && lv.gen.date === key) return true;
    return startGenerated('daily', seed, resume ? resume.moves : null, resume ? resume.hints : 0, key);
  }
  function paintMode() {
    var gen = lv.gen, daily = gen && gen.kind === 'daily';
    $('lv-mode').hidden = !!gen;
    $('lv-world').textContent = daily ? 'Daily' + (gen.date ? ' ' + gen.date : '') : gen ? 'Random picnic' : 'World ' + lv.world + ' ' + R.WORLDS[lv.world - 1].name;
    $('lv-title').textContent = lv.name;
    document.body.dataset.world = lv.world;
    document.body.dataset.play = gen ? gen.kind : 'levels';
    var today = window.PicnicGenerate.dateKey(new Date());
    $('daily-tag').hidden = !(daily && gen.date === today);
    if (!gen) {
      var ofW = R.levelsOf(LEVELS, lv.world), k = ofW.indexOf(lv) + 1;
      $('lv-num').textContent = k; $('lv-of').textContent = ofW.length;
    }
  }
  function paintStars() {
    var el = $('lv-stars');
    if (lv.gen) { el.textContent = ''; el.setAttribute('aria-label', lv.gen.kind === 'daily' ? 'Daily picnic' : 'Random picnic'); return; }
    var n = sv.stars[lv.id] || 0;
    el.textContent = '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
    el.setAttribute('aria-label', n ? 'Best: ' + n + ' of 3 stars' : 'Not cleared yet');
  }

  // Screen-reader summary. The board live region announces once per tap (not once per ant), while the canvas
  // label follows the visible board. Slots have their own region with the same progress as the bars.
  function announceBoard(announce) {
    var left = st.left, total = st.total;
    canvas.setAttribute('aria-label', 'The picnic picture: ' + left + ' of ' + total + ' blocks left');
    if (announce !== false) boardLive.textContent = left + ' of ' + total + ' blocks left.';
  }
  function announceSlots() {
    // The same filtered list the slot row draws: mid-run that is animSlots()'s list, not raw anim.slots.
    var list = drawnSlots();
    var text = list.map(function (t) {
      var total = t.total == null ? t.n : t.total, eaten = Math.max(0, total - t.n);
      return name(t.c) + ': ' + eaten + ' of ' + total + ' blocks eaten, ' + t.n + ' ants left' +
        (t.state === 'wait' ? ', waiting' : '');
    }).join('. ');
    slotLive.textContent = text || 'No tiles in the active slots.';
  }

  // The board takes the height left after everything else. The queue tray is short and fully on screen, so its
  // whole height (not just a few rows) is measured: the board uses the space the old deep grid left free.
  function size() {
    var W = Math.min(wrap.parentNode.clientWidth || 360, 560), cw = lv.rows[0].length + 2, ch = lv.rows.length + 2 + Art.HILL;
    wrap.style.height = '0px';
    var pad = document.querySelector('.pad').getBoundingClientRect().bottom + window.scrollY;
    var hMax = Math.max(window.innerHeight < 620 ? 110 : 150, window.innerHeight - pad - 6);
    W = Math.min(W, Math.floor(hMax * cw / ch));
    var H = Math.round(W * ch / cw), dpr = Math.min(2, window.devicePixelRatio || 1);
    wrap.style.width = W + 'px'; wrap.style.height = H + 'px';
    canvas.width = W * dpr; canvas.height = H * dpr;
    view = Art.layout(W, H, lv.rows[0].length, lv.rows.length); view.dpr = dpr;
    draw();
  }

  // ---- drawing ----
  function shownCells() {
    if (!anim) return st.cells;
    var c = anim.cells.slice();
    Object.keys(anim.ants.gone).forEach(function (i) { c[i] = ''; });
    return c;
  }
  function draw() {
    if (!view) return;
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    Art.cloth(g, view.W, view.H);
    Art.napkin(g, view);
    var cells = shownCells(), open = P.open({ w: st.w, h: st.h, cells: cells });
    Art.picture(g, view, cells, lv.pal, anim ? function (i) { var k = anim.ants.show(i); return k == null ? 1 : k; } : null, marks, mode === 'won' ? null : open);
    Art.hill(g, view);
    if (anim) anim.ants.draw(g);
    crumbs.draw(g);
  }
  var raf = 0, last = 0;
  function frame(t) {
    raf = 0;
    var dt = Math.min(1 / 30, last ? (t - last) / 1000 : 1 / 60); last = t;
    if (anim) {
      var ev = anim.ants.step(dt), changed = false;
      ev.started.forEach(function (id) { anim.slots.forEach(function (x) { if (x.id === id && x.state !== 'eat') { x.state = 'eat'; changed = true; } }); });
      ev.bite.forEach(function () { sfx('chomp'); });
      ev.gone.forEach(function (e) {
        anim.slots.forEach(function (x) { if (x.id === e.id) x.n--; }); changed = true;
        var p = Art.cellXY(view, e.i); crumbs.add(p.x, p.y, lv.pal[e.c][0], e.i);
      });
      if (changed) { anim.slots = anim.slots.filter(function (x) { return x.n > 0; }); animSlots(); announceSlots(); }
      if (anim.ants.done) { anim = null; paintSlots(); after(null, false, true); announceSlots(); }
    }
    var moving = crumbs.step(dt);
    draw();
    if (anim || moving) kick(); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function finishAnim() { if (anim) { anim = null; crumbs.list = []; paintSlots(); after(null, true, true); announceSlots(); draw(); } }

  // ---- tray, slots ----
  // The shown slots mid-run. A tile the rules have finished may still count down here; when the row is over the
  // cap, the oldest such tiles leave first (the rules freed their slot), so a new tile always shows.
  function drawnSlots() {
    if (!anim) return slotList(st);
    var alive = {}, list = anim.slots, over;
    st.slots.forEach(function (t) { alive[t.id] = 1; });
    over = list.length - st.cap;
    if (over > 0) list = list.filter(function (x) { if (over > 0 && !alive[x.id]) { over--; return false; } return true; });
    return list;
  }
  function animSlots(o) {
    T.slots(slotsEl, drawnSlots(), st.cap, lv.pal, o, P.extrasLeft(st));
  }
  function slotList(s) { return s.slots.map(function (t) { return { c: t.c, n: t.n, total: t.total == null ? t.n : t.total, id: t.id, state: 'wait' }; }); }
  function paintSlots(o) { T.slots(slotsEl, slotList(st), st.cap, lv.pal, o || { shake: mode === 'stuck' }, P.extrasLeft(st)); }
  function paintTray() {
    var stat = P.status(st);
    T.tray(trayEl, st.grid, st.g, stat, lv.pal, { hint: hintCell, onPick: pick });
  }

  // ---- play ----
  function say(t) { msgEl.textContent = t; live.textContent = t; }
  function name(c) { return lv.pal[c][1]; }
  var WHY = {
    frozen: 'Frozen. Ice melts once 2 tiles have been taken from the tray.',
    locked: 'Locked. Take the tile with the matching key first.',
    full: 'No free slot. Wait for a tile to finish, or Retry.',
    pair: 'Linked tiles need 2 free slots.',
    empty: ''
  };
  function pick(i) {
    if (mode !== 'play') return;
    var r = P.pick(st, i);
    if (!r.ok) {
      if (r.why === 'empty') return;
      sfx('error'); say(WHY[r.why] || WHY.full);
      if (r.why === 'full' || r.why === 'pair') Array.prototype.forEach.call(slotsEl.querySelectorAll('.tile'), function (e) { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); setTimeout(function () { e.classList.remove('shake'); }, 600); });
      T.shakeCell(trayEl, i);
      return;
    }
    sfx('tap');
    var rects = {}; (r.tiles.length ? r.tiles : [r.tile]).forEach(function (t) { rects[t.i] = T.cellRect(trayEl, t.i); });
    var prev = st;
    st = r.state; hintCell = null; marks = null;
    announceBoard();
    paintTray();
    if (r.tile.x) {                      // an extra slot: one more slot, no ants
      if (anim) animSlots({ opened: true }); else paintSlots({ opened: true });
      say('A spare slot opens: ' + st.cap + ' slots now.' + (r.log.length ? ' Waiting tiles eat ' + r.log.length + '.' : ''));
      announceSlots();
      if (!anim) after(r); save(); return;
    }
    var tiles = r.tiles.map(function (t) { return { c: t.c, n: t.n, total: t.total, id: t.id, state: 'wait' }; });
    if (anim) {                          // ants already walk: this pick joins the run
      anim.slots = anim.slots.concat(tiles); anim.ants.add(r.log);
      animSlots(); flyAll(r, rects); kick();
    } else if (!calm() && r.log.length) {
      anim = { ants: new PF.Ants(view, prev.cells, r.log, lv.pal), cells: prev.cells, slots: slotList(prev).concat(tiles) };
      anim.ants.speed = sv.speed;
      animSlots(); flyAll(r, rects);
      kick();
    } else {
      paintSlots(); flyAll(r, rects);
      crumbs.list = [];
    }
    announceSlots();
    report(r);
    if (anim) {                        // the rules settled on the tap; only a short finish may wait for the art
      anim.ants.speed = sv.speed;
      if (P.won(st) || P.lost(st)) anim.ants.finish(1.0);
    }
    if (!anim) after(r);
    else { canvas.dataset.moves = st.moves.join(','); }
    save();
  }
  function flyAll(r, rects) { r.tiles.forEach(function (t) { T.fly(slotsEl.querySelector('[data-id="' + t.id + '"]'), rects[t.i]); }); }
  // What the last pick did, in words.
  function report(r) {
    var ids = {}; r.tiles.forEach(function (t) { ids[t.id] = 1; });
    var own = r.log.filter(function (e) { return ids[e.id]; }).length, others = r.log.length - own, nm = r.tiles.map(function (t) { return name(t.c); }).join(' + ');
    var n = r.tiles.reduce(function (a, t) { return a + t.n; }, 0);
    if (!r.log.length) say(nm + (r.tiles.length > 1 ? ' wait' : ' waits') + ': walled in. It eats once a way opens.');
    else if (own === n) say(nm + ' ants eat ' + own + '.' + (others ? ' Waiting tiles eat ' + others + ' more.' : ''));
    else if (own) say(nm + ' ants eat ' + own + ', then wait for ' + (n - own) + ' walled-in blocks.' + (others ? ' Waiting tiles eat ' + others + '.' : ''));
    else say(nm + ' waits. Waiting tiles eat ' + others + '.');
  }
  // After a pick settles (r: the pick, or null). quiet: no sound. done: the ants just got home.
  function after(r, quiet, done) {
    if (P.won(st)) mode = 'won';
    else if (P.lost(st)) mode = 'stuck';
    else mode = 'play';
    if (mode !== 'play') { var card = document.querySelector('.ln-toast'); if (card) card.hidden = true; }
    if (!r && !done) say(lv.tip);
    if (mode === 'stuck') {
      marks = {};
      var wait = {}; st.slots.forEach(function (t) { wait[t.c] = 1; });
      st.cells.forEach(function (ch, i) { if (wait[ch]) marks[i] = 1; });
      paintSlots({ shake: true });
      var names = st.slots.map(function (t) { return name(t.c); });
      say('Stuck: every slot waits (' + names.join(', ') + ') and no ant can reach its colour. Tap Retry.');
      pnTitle.textContent = 'Slots are full';
      pnText.textContent = names.join(', ') + ' wait. Tap Retry to start the level again.';
      pnNext.hidden = true; pnAgain.textContent = 'Retry';
      panel.hidden = false; panel.classList.add('stuck');
      if (!quiet) sfx('lose');
      if (!quiet) pnAgain.focus({ preventScroll: true });
    } else { panel.classList.remove('stuck'); if (mode === 'play') panel.hidden = true; }
    draw();
    $('hint').disabled = mode !== 'play';
    canvas.dataset.mode = mode; canvas.dataset.moves = st.moves.join(',');
    if (mode === 'won') { if (r || done) won(); else showWin(); }
  }
  function nextId() { if (lv.gen) return 0; var n = lv.id + 1; return n <= LEVELS.length && R.levelOpen(sv, LEVELS, n) ? n : 0; }
  function showWin(got) {
    var all = !lv.gen && lv.id === LEVELS.length, n = lv.gen ? 0 : (got || sv.stars[lv.id] || 0);
    pnTitle.textContent = lv.gen ? (lv.gen.kind === 'daily' ? 'Daily cleared!' : 'Random cleared!') :
      all ? 'All ' + LEVELS.length + ' picnics cleared!' : 'Picnic cleared! ' + '\u2605\u2605\u2605'.slice(0, n) + '\u2606\u2606\u2606'.slice(0, 3 - n);
    pnText.textContent = all ? 'That is every level. Thank you for playing Pip Picnic.' :
      lv.name + ': every block eaten with ' + st.moves.length + ' taps' + (hints ? ' and ' + hints + (hints === 1 ? ' hint.' : ' hints.') : ', no hints.');
    var nx = nextId();
    pnNext.hidden = all || !nx; pnNext.textContent = nx && LEVELS[nx - 1].world !== lv.world ? 'Next World' : 'Next level';
    pnAgain.textContent = 'Play again';
    panel.hidden = false;
    (pnNext.hidden ? pnAgain : pnNext).focus({ preventScroll: true });
  }
  function won() {
    var gen = lv.gen, first = !gen && !sv.done[lv.id];
    var before = gen ? [] : R.WORLDS.map(function (W) { return R.worldOpen(sv, LEVELS, W.id); });
    var got = gen ? 0 : R.stars(hints);
    if (!gen) {
      sv.done[lv.id] = true; sv.stars[lv.id] = Math.max(sv.stars[lv.id] || 0, got);
      paintStars();
    }
    if (window.Stats) {
      if (gen) {
        var today = window.PicnicGenerate.dateKey(new Date());
        // Daily clears the menu's daily mark like other daily games; Random is a normal win.
        Stats.record('pippicnic', { result: 'win', extra: { taps: st.moves.length },
          daily: gen.kind === 'daily' && gen.date === today });
      } else {
        Stats.record('pippicnic', { result: 'win', score: lv.id, level: 'all', extra: { taps: st.moves.length } });
      }
    }
    sfx('win');
    if (window.FX && !calm() && FX.confetti) FX.confetti(first ? 50 : 24);
    showWin(got); save();
    var opened = gen ? [] : R.WORLDS.filter(function (W, k) { return !before[k] && R.worldOpen(sv, LEVELS, W.id); });
    if (opened.length && window.PicnicWorlds) PicnicWorlds.opened(opened[0].id);
    if (opened.length) say('World ' + opened[0].id + ', ' + opened[0].name + ', is open!');
  }
  // Retry is the only way back: it snaps any walking ants away and starts the level again. A level in progress
  // asks first, from both the button and the R key; a fresh or finished level restarts without a question.
  function restart(h) { if (lv.gen) begin(lv, null, h); else start(lv.id, null, h); }
  function retry() {
    if (mode === 'play' && st.moves.length && !window.confirm('Restart this picnic? Your taps so far will be lost.')) return;
    restart(hints); say('A fresh picnic. ' + lv.tip);
  }
  function hint() {
    if (mode !== 'play') return;
    finishAnim();
    if (mode !== 'play') return;
    var h = P.hint(st, 6000, lv.line);
    if (h == null) { say('No way to clear it from here. Tap Retry.'); return; }
    hints++; save();
    hintCell = h; paintTray(); var t = P.tileAt(st, h);
    say(t.x ? 'Try the spare-slot blanket.' : 'Try ' + name(t.tiles[0].c) + ' ' + t.tiles[0].n + ' (column ' + (h + 1) + ').');
  }

  $('retry').addEventListener('click', retry);
  $('hint').addEventListener('click', hint);
  $('random').addEventListener('click', function () { sfx('tap'); startRandom(); });
  $('daily').addEventListener('click', function () { sfx('tap'); startDaily(); });
  speedBtn.addEventListener('click', function () { sfx('tap'); setSpeed(sv.speed === 2 ? 1 : 2); });
  pnNext.addEventListener('click', function () { var n = nextId(); if (n) start(n); });
  pnAgain.addEventListener('click', function () { restart(0); });
  $('b-how').addEventListener('click', function () { var d = $('howto'); d.open = true; d.scrollIntoView({ block: 'nearest' }); });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || document.body.classList.contains('on-map')) return;
    var k = e.key;
    if (k === 'r' || k === 'R') retry();
    else if (k === 'h' || k === 'H') hint();
  });
  var rs = 0;
  window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { finishAnim(); paintTray(); size(); }, 120); });
  // The win/stuck panel must not be clipped by the board, and the zoom button must not sit under its buttons.
  // Zoom is suppressed while the panel is open; the board then takes the space its row used.
  new MutationObserver(function () {
    var open = !panel.hidden;
    wrap.classList.toggle('panel-open', open);
    if (window.PicnicZoom && PicnicZoom.panel) PicnicZoom.panel(open);
    size();
  }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  // js/theme.js (Auto / Light / Dark) tells the canvas to repaint its cloth and open-block ink.
  window.addEventListener('themechange', function () { if (!view) return; view.pic = null; draw(); });

  // Tests and ui/worlds.js read these.
  window.PicnicUI = { pick: pick, retry: retry, hint: hint, start: function (id) { start(id); }, state: function () { return st; },
    level: function () { return lv; }, mode: function () { return mode; }, busy: function () { return !!anim; }, save: function () { return sv; },
    shown: function () { return shownCells(); }, shownSlots: function () { return anim ? anim.slots.length : st.slots.length; },
    open: function (id) { return R.levelOpen(sv, LEVELS, id); }, resize: function () { paintTray(); size(); },
    speed: function () { return sv.speed; }, setSpeed: setSpeed, startRandom: startRandom, startDaily: startDaily,
    genSeed: function (d) { return PicnicGenerate.dailySeed(d); } };

  var q = /[?&]level=(\d+)/.exec(location.search);
  var resumed = !q && sv.gen && startGenerated(sv.gen.kind, sv.gen.seed, sv.gen.moves, sv.gen.hints, sv.gen.date);
  if (resumed) { /* the random/daily game in play */ }
  else if (q && R.levelOpen(sv, LEVELS, +q[1])) start(+q[1]);
  else start(sv.cur, sv.moves, sv.hints);
})();
