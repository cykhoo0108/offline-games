// Pip Picnic screen (v2): the board canvas, the active slots, the tray, Retry / Hint, the level dots, the
// win and stuck cards, and the save og.pippicnic.v2 ({ at: highest open level, done: { id: true }, cur: level id,
// moves: [column taps] }). A v1 save is moved over once (cleared levels kept by picture). A tap made while ants
// walk acts at once: the rules run, the tile takes its slot and its ants join the live run (PicnicFx Ants.add).
// No Undo: Retry starts the level again. Effects off or reduced motion: a tap eats at once, no ants walk.
(function () {
  'use strict';
  var KEY = 'og.pippicnic.v2', OLD = 'og.pippicnic.v1';
  var P = window.Picnic, Art = window.PicnicArt, PF = window.PicnicFx, T = window.PicnicTray, LEVELS = window.PicnicLevels;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('board'), g = canvas.getContext('2d'), wrap = $('wrap');
  var msgEl = $('msg'), slotsEl = $('slots'), trayEl = $('tray'), dotsEl = $('lv-dots'), live = $('live');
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
  // v1 levels 1-5 were Ice cream, Toadstool, Cherries, Big toadstool, Cupcake: now levels 1, 2, 3, 5 and 6.
  var V1 = { 1: 1, 2: 2, 3: 3, 4: 5, 5: 6 };
  function migrate(o) {
    var done = {}, top = 0;
    Object.keys(o.done || {}).forEach(function (k) { var n = V1[k]; if (n && o.done[k]) { done[n] = true; top = Math.max(top, n); } });
    var at = Math.min(LEVELS.length, Math.max(1, V1[o.at] || 1, top ? top + 1 : 1));
    return { at: at, done: done, cur: Math.min(at, V1[o.cur] || 1), moves: [] };
  }
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') {
      var o = null;
      try { o = JSON.parse(localStorage.getItem(OLD)); } catch (e) { o = null; }
      s = o && typeof o === 'object' ? migrate(o) : { at: 1, done: {}, cur: 1, moves: [] };
      try { localStorage.setItem(KEY, JSON.stringify(s)); if (o) localStorage.removeItem(OLD); } catch (e) { /* not saved */ }
    }
    var at = Math.max(1, Math.min(LEVELS.length, s.at | 0 || 1));
    return { at: at, done: s.done || {}, cur: Math.max(1, Math.min(at, s.cur | 0 || 1)), moves: Array.isArray(s.moves) ? s.moves : [] };
  }
  function save() {
    sv.cur = lv.id; sv.moves = st.moves.slice();
    try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { /* not saved */ }
  }

  var sv = load(), lv = null, st = null, view = null, crumbs = new PF.Crumbs();
  // While ants walk: { ants (one run, later picks merged in), cells (shown board before the run's first pick),
  // slots (shown) }. st is always the truth; the run ends with the shown board equal to st.cells.
  var anim = null;
  var hintCol = null, mode = 'play', marks = null;   // play | stuck | won

  // ---- level ----
  function start(id, moves) {
    lv = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, id - 1))];
    st = P.start(lv); anim = null; hintCol = null; mode = 'play'; marks = null; crumbs.list = [];
    (moves || []).forEach(function (k) { var r = P.pick(st, k); if (r.ok) st = r.state; });
    $('lv-num').textContent = lv.id; $('lv-of').textContent = LEVELS.length; $('lv-title').textContent = lv.name;
    panel.hidden = true;
    buildDots(); paintTray(); paintSlots(); size();
    after(null, true);
    save();
  }

  function size() {
    var W = Math.min(wrap.parentNode.clientWidth || 360, 560), cw = lv.rows[0].length + 2, ch = lv.rows.length + 2 + Art.HILL;
    // the board takes the height the rest of the screen leaves (slots, tray and buttons stay on the first screen)
    wrap.style.height = '0px';
    var pad = document.querySelector('.pad').getBoundingClientRect().bottom + window.scrollY;
    var hMax = Math.max(150, window.innerHeight - pad - 6);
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
      ev.gone.forEach(function (e) {
        anim.slots.forEach(function (x) { if (x.id === e.id) x.n--; }); changed = true;
        var p = Art.cellXY(view, e.i); crumbs.add(p.x, p.y, lv.pal[e.c][0], e.i);
      });
      if (changed) { anim.slots = anim.slots.filter(function (x) { return x.n > 0; }); animSlots(); }
      if (anim.ants.done) { anim = null; paintSlots(); after(null, false, true); }
    }
    var moving = crumbs.step(dt);
    draw();
    if (anim || moving) kick(); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function finishAnim() { if (anim) { anim = null; crumbs.list = []; paintSlots(); after(null, true, true); draw(); } }

  // ---- tray, slots, dots ----
  // The shown slots mid-run. A tile the rules have finished may still count down here; when the row is over the
  // cap, the oldest such tiles leave first (the rules freed their slot), so a new tile always shows.
  function animSlots(o) {
    var live = {}, list = anim.slots, over;
    st.slots.forEach(function (t) { live[t.id] = 1; });
    over = list.length - st.cap;
    if (over > 0) list = list.filter(function (x) { if (over > 0 && !live[x.id]) { over--; return false; } return true; });
    T.slots(slotsEl, list, st.cap, lv.pal, o);
  }
  function slotList(s) { return s.slots.map(function (t) { return { c: t.c, n: t.n, id: t.id, state: 'wait' }; }); }
  function paintSlots(o) { T.slots(slotsEl, slotList(st), st.cap, lv.pal, o || { shake: mode === 'stuck' }); paintCounts(); }
  function paintTray() { T.tray(trayEl, st.tray, st.at, lv.pal, { hint: hintCol, onPick: pick, small: window.innerHeight < 700 }); paintCounts(); }
  function paintCounts() {
    var used = st.slots.length, n = 0;   // the rules' count: what a tap can use
    st.tray.forEach(function (c, k) { n += c.length - st.at[k]; });
    $('slot-ct').textContent = used + ' of ' + st.cap + ' used';
    $('tray-ct').textContent = n + (n === 1 ? ' tile left' : ' tiles left');
  }
  function buildDots() {
    dotsEl.innerHTML = '';
    LEVELS.forEach(function (L) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'dot' + (L.id === lv.id ? ' on' : '') + (sv.done[L.id] ? ' done' : '');
      b.textContent = L.id; b.disabled = L.id > sv.at;
      b.setAttribute('aria-label', 'Level ' + L.id + ', ' + L.name + (sv.done[L.id] ? ', cleared' : L.id > sv.at ? ', locked' : ''));
      if (L.id === lv.id) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', function () { if (L.id !== lv.id || mode !== 'play') start(L.id); });
      dotsEl.appendChild(b);
    });
  }

  // ---- play ----
  function say(t) { msgEl.textContent = t; live.textContent = t; }
  function name(c) { return lv.pal[c][1]; }
  function pick(k) {
    if (mode !== 'play') return;
    var r = P.pick(st, k);
    if (!r.ok) {
      sfx('error');
      say(r.why === 'full' ? 'No free slot. Wait for a tile to finish, or Retry.' : 'That column is empty.');
      Array.prototype.forEach.call(slotsEl.querySelectorAll('.tile'), function (e) { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); setTimeout(function () { e.classList.remove('shake'); }, 600); });
      return;
    }
    sfx('tap');
    var from = T.frontRect(trayEl, k), prev = st;
    st = r.state; hintCol = null; marks = null;
    var tile = { c: r.tile.c, n: r.tile.n, id: r.tile.id, state: 'wait' };
    paintTray();
    if (anim) {                          // ants already walk: this pick joins the run
      anim.slots.push(tile); anim.ants.add(r.log);
      animSlots({ fly: r.tile.id, from: from }); paintCounts(); kick();
    } else if (!calm() && r.log.length) {
      anim = { ants: new PF.Ants(view, prev.cells, r.log, lv.pal), cells: prev.cells, slots: slotList(prev).concat([tile]) };
      animSlots({ fly: r.tile.id, from: from });
      paintCounts(); kick();
    } else {
      paintSlots({ fly: r.tile.id, from: from });
      crumbs.list = [];
    }
    report(r);
    if (!anim) after(r);
    else { canvas.dataset.moves = st.moves.join(''); }
    save();
  }
  // What the last pick did, in words.
  function report(r) {
    var own = r.log.filter(function (e) { return e.id === r.tile.id; }).length, others = r.log.length - own, nm = name(r.tile.c);
    if (!r.log.length) say(nm + ' waits: its blocks are walled in. It eats once a way opens.');
    else if (own === r.tile.n) say(nm + ' ants eat ' + own + '.' + (others ? ' Waiting tiles eat ' + others + ' more.' : ''));
    else if (own) say(nm + ' ants eat ' + own + ', then wait for ' + (r.tile.n - own) + ' walled-in blocks.' + (others ? ' Waiting tiles eat ' + others + '.' : ''));
    else say(nm + ' waits. Waiting tiles eat ' + others + '.');
  }
  // After a pick settles (r: the pick, or null). quiet: no sound. done: the ants just got home.
  function after(r, quiet, done) {
    if (P.won(st)) mode = 'won';
    else if (P.lost(st)) mode = 'stuck';
    else mode = 'play';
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
    canvas.dataset.mode = mode; canvas.dataset.moves = st.moves.join('');
    if (mode === 'won') { if (r || done) won(); else showWin(); }
  }
  function showWin() {
    var all = lv.id === LEVELS.length;
    pnTitle.textContent = all ? 'All ' + LEVELS.length + ' picnics cleared!' : 'Picnic cleared!';
    pnText.textContent = all ? 'That is every level. Thank you for playing Pip Picnic.' :
      'Level ' + lv.id + ', ' + lv.name + ': every block eaten with ' + st.moves.length + ' tiles.';
    pnNext.hidden = all; pnAgain.textContent = 'Play again';
    panel.hidden = false;
    (pnNext.hidden ? pnAgain : pnNext).focus({ preventScroll: true });
  }
  function won() {
    var first = !sv.done[lv.id];
    sv.done[lv.id] = true; sv.at = Math.max(sv.at, Math.min(LEVELS.length, lv.id + 1));
    buildDots();
    if (window.Stats) Stats.record('pippicnic', { result: 'win', score: lv.id, level: 'all', extra: { taps: st.moves.length } });
    sfx('win');
    if (window.FX && !calm() && FX.confetti) FX.confetti(first ? 50 : 24);
    showWin(); save();
  }
  // Retry is the only way back: it snaps any walking ants away and starts the level again.
  function retry() { start(lv.id); say('A fresh picnic. ' + lv.tip); }
  function hint() {
    if (mode !== 'play') return;
    finishAnim();
    if (mode !== 'play') return;
    var h = P.hint(st);
    if (h == null) { say('No way to clear it from here. Tap Retry.'); return; }
    hintCol = h; paintTray(); var t = P.front(st, h);
    say('Try ' + name(t.c) + ' ' + t.n + ' (column ' + (h + 1) + ').');
  }

  $('retry').addEventListener('click', retry);
  $('hint').addEventListener('click', hint);
  pnNext.addEventListener('click', function () { start(lv.id + 1); });
  pnAgain.addEventListener('click', function () { start(lv.id); });
  $('b-how').addEventListener('click', function () { var d = $('howto'); d.open = true; d.scrollIntoView({ block: 'nearest' }); });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (/^[1-9]$/.test(k)) { if (+k <= st.tray.length) { pick(+k - 1); e.preventDefault(); } }
    else if (k === 'r' || k === 'R') retry();
    else if (k === 'h' || k === 'H') hint();
  });
  var rs = 0;
  window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { finishAnim(); paintTray(); size(); }, 120); });

  // Tests read these.
  window.PicnicUI = { pick: pick, retry: retry, hint: hint, start: start, state: function () { return st; },
    level: function () { return lv; }, mode: function () { return mode; }, busy: function () { return !!anim; },
    shown: function () { return shownCells(); }, shownSlots: function () { return anim ? anim.slots.length : st.slots.length; } };

  var q = /[?&]level=(\d)/.exec(location.search);
  if (q && +q[1] <= sv.at) start(+q[1]);
  else start(sv.cur, sv.moves);
})();
