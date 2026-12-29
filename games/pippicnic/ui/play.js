// Pip Picnic screen: the board canvas, the nest row, Undo / Retry / Hint, the level dots, the win card and the
// save og.pippicnic.v1 ({ at: highest open level, done: { id: true }, cur: level id, taps: [letters] }).
// Effects off or reduced motion: a tap eats at once, no ants walk.
(function () {
  'use strict';
  var KEY = 'og.pippicnic.v1';
  var P = window.Picnic, Art = window.PicnicArt, PF = window.PicnicFx, LEVELS = window.PicnicLevels;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('board'), g = canvas.getContext('2d'), wrap = $('wrap');
  var msgEl = $('msg'), nestsEl = $('nests'), dotsEl = $('lv-dots'), live = $('live');
  var panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), pnNext = $('pn-next'), pnAgain = $('pn-again');

  var STATS = {
    id: 'pippicnic', name: 'Pip Picnic', href: 'games/pippicnic/',
    fields: [{ id: 'played', label: 'Levels cleared' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Highest level cleared' }],
    sums: [{ key: 'taps', label: 'Nests tapped' }, { key: 'undos', label: 'Undos' }]
  };
  if (window.Stats && !Stats.get(STATS.id)) Stats.register(STATS);

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function calm() { return mq.matches || (window.FX && FX.on && !FX.on()); }
  function sfx(n) { if (window.SFX) SFX.play(n); }

  var sv = load(), lv = null, st = null, hist = [], undos = 0, view = null, swarm = null, crumbs = new PF.Crumbs();
  var hold = null;          // the cells as they were before the running swarm (drawn until each pixel is bitten)
  var marks = null;         // stranded pixels, drawn with a ring
  var hintKey = null, mode = 'play';   // play | stuck | won

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return { at: s.at || 1, done: s.done || {}, cur: s.cur || 1, taps: s.taps || [] }; } catch (e) { /* new */ }
    return { at: 1, done: {}, cur: 1, taps: [] };
  }
  function save() {
    sv.cur = lv.id; sv.taps = st.taps.slice();
    try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { /* not saved */ }
  }

  // ---- level ----
  function cols() { return P.colours(lv); }
  function nestOf(c) { var k = cols().map(function (x) { return x.key; }).indexOf(c); return P.nestCell(st, k, cols().length); }
  function start(id, taps) {
    lv = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, id - 1))];
    st = P.newGame(lv); hist = []; swarm = null; hold = null; marks = null; hintKey = null; mode = 'play';
    (taps || []).forEach(function (c) { var r = P.tap(st, c); if (r.ok) { hist.push(st); st = r.state; } });
    $('lv-num').textContent = lv.id; $('lv-title').textContent = lv.name;
    panel.hidden = true;
    size(); buildNests(); buildDots();
    after(null, true);
    save();
  }

  function size() {
    var W = Math.min(wrap.parentNode.clientWidth || 360, 560), cellsW = lv.rows[0].length + 2, cellsH = lv.rows.length + 2;
    var hMax = Math.max(220, window.innerHeight - 330);
    W = Math.min(W, Math.floor(hMax * cellsW / cellsH));
    var H = Math.round(W * cellsH / cellsW), dpr = Math.min(2, window.devicePixelRatio || 1);
    wrap.style.width = W + 'px'; wrap.style.height = H + 'px';
    canvas.width = W * dpr; canvas.height = H * dpr;
    view = Art.layout(W, H, lv.rows[0].length, lv.rows.length); view.dpr = dpr;
    draw();
  }

  // ---- drawing ----
  function draw() {
    if (!view) return;
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    Art.cloth(g, view.W, view.H);
    Art.napkin(g, view);
    var cells = hold || st.cells, pal = lv.pal;
    Art.picture(g, view, cells, pal, swarm && hold ? function (i) {
      if (!st.cells[i] && hold[i]) { var k = swarm.show(i); return k == null ? 0 : k; }
      return 1;
    } : null, marks);
    if (swarm) swarm.draw(g);
    crumbs.draw(g);
  }
  var raf = 0, last = 0, bitten = {};
  function frame(t) {
    raf = 0;
    var dt = Math.min(1 / 30, last ? (t - last) / 1000 : 1 / 60); last = t;
    var moving = false;
    if (swarm) {
      moving = swarm.step(dt) || moving;
      Object.keys(swarm.bite).forEach(function (i) {
        if (!bitten[i] && swarm.show(+i) < 1) {
          bitten[i] = 1;
          var c = view.cell, X = i % view.w, Y = (i - X) / view.w;
          crumbs.add(view.x + (X + 0.5) * c, view.y + (Y + 0.5) * c, lv.pal[hold[i]][0], +i);
        }
      });
      if (swarm.done) { swarm = null; hold = null; bitten = {}; settle(); }
    }
    moving = crumbs.step(dt) || moving;
    draw();
    if (moving || swarm) kick(); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function finishAnim() { if (swarm) { swarm = null; hold = null; bitten = {}; crumbs.list = []; settle(); draw(); } }

  // ---- nests ----
  function buildNests() {
    nestsEl.innerHTML = '';
    cols().forEach(function (c, k) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn nest'; b.dataset.c = c.key;
      b.innerHTML = Art.nestSVG(lv.pal[c.key][0]) + '<span class="nm">' + lv.pal[c.key][1] + '</span><span class="ct"></span>';
      b.title = lv.pal[c.key][1] + ' nest (' + (k + 1) + ')';
      b.addEventListener('click', function () { tap(c.key); });
      nestsEl.appendChild(b);
    });
    nestsEl.style.setProperty('--n', cols().length);
  }
  function paintNests() {
    Array.prototype.forEach.call(nestsEl.children, function (b) {
      var c = b.dataset.c, left = P.left(st, c), spent = st.swarms[c] <= 0, why = P.canTap(st, c);
      b.querySelector('.ct').textContent = left ? left + ' left' : 'eaten';
      b.classList.toggle('spent', spent || !left);
      b.classList.toggle('stranded', spent && left > 0);
      b.classList.toggle('wait', why === 'blocked');
      b.classList.toggle('hinted', hintKey === c);
      b.setAttribute('aria-label', lv.pal[c][1] + ' nest, ' + (left ? left + ' pixels left' : 'all eaten') +
        (spent && left ? ', swarm used, crumbs stranded' : spent || !left ? ', done' : why === 'blocked' ? ', walled in for now' : ''));
    });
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
  function tap(c) {
    if (mode === 'won') return;
    finishAnim();
    var r = P.tap(st, c, nestOf(c));
    if (!r.ok) {
      sfx('error');
      if (r.why === 'blocked') say(name(c) + ' ants can\u2019t reach any ' + name(c).toLowerCase() + ' yet. Something is in the way.');
      else if (r.why === 'gone') say('All the ' + name(c).toLowerCase() + ' is eaten.');
      else say('The ' + name(c).toLowerCase() + ' swarm is out already.');
      var b = nestsEl.querySelector('[data-c="' + c + '"]');
      if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      return;
    }
    sfx('tap');
    hist.push(st); hold = st.cells; st = r.state; hintKey = null; marks = null;
    if (!calm()) { swarm = new PF.Swarm(view, r.eaten, { colour: lv.pal[c][0] }); bitten = {}; kick(); } else hold = null;
    after(r);
    save();
  }
  // r: the tap just made (or null on load). quiet: no sound.
  function after(r, quiet) {
    var stranded = P.stranded(st);
    if (P.won(st)) mode = 'won';
    else if (P.lost(st)) mode = 'stuck';
    else mode = 'play';
    if (r) {
      var c = st.taps[st.taps.length - 1];
      if (r.left) say(name(c) + ' ants ate ' + r.eaten.length + '. ' + r.left + (r.left === 1 ? ' crumb was' : ' crumbs were') + ' walled in.');
      else say(name(c) + ' ants ate all ' + r.eaten.length + '.');
    } else say(lv.tip);
    if (mode === 'stuck' || stranded.length) {
      marks = {};
      st.cells.forEach(function (ch, i) { if (ch && stranded.indexOf(ch) >= 0) marks[i] = 1; });
    }
    if (mode === 'stuck') {
      var n = 0; stranded.forEach(function (ch) { n += P.left(st, ch); });
      var who = r && st.taps.length ? name(st.taps[st.taps.length - 1]) + ' ants ate ' + r.eaten.length + '. ' : '';
      say(who + 'Stuck: ' + n + (n === 1 ? ' crumb is' : ' crumbs are') + ' walled in for good. Undo or Retry.');
      if (!quiet) setTimeout(function () { if (mode === 'stuck') sfx('lose'); }, swarm ? 700 : 0);
    }
    paintNests(); draw();
    $('undo').disabled = !hist.length; $('hint').disabled = mode !== 'play';
    canvas.dataset.mode = mode; canvas.dataset.taps = st.taps.join('');
    if (mode === 'won' && r) won(); else if (mode === 'won') settle();
  }
  // When the swarm is home: show the win card.
  function settle() {
    if (mode !== 'won' || swarm) return;
    pnTitle.textContent = lv.id === LEVELS.length ? 'All 5 picnics cleared!' : 'Picnic cleared!';
    pnText.textContent = lv.id === LEVELS.length ? 'That is every level for now. Thank you for testing Pip Picnic.' :
      'Level ' + lv.id + ', ' + lv.name + ', in ' + st.taps.length + ' taps.';
    pnNext.hidden = lv.id === LEVELS.length;
    panel.hidden = false;
    (pnNext.hidden ? pnAgain : pnNext).focus({ preventScroll: true });
  }
  function won() {
    var first = !sv.done[lv.id];
    sv.done[lv.id] = true; sv.at = Math.max(sv.at, Math.min(LEVELS.length, lv.id + 1));
    buildDots();
    if (window.Stats) Stats.record('pippicnic', { result: 'win', score: lv.id, level: 'all', extra: { taps: st.taps.length, undos: undos } });
    undos = 0;
    sfx('win');
    if (window.FX && !calm()) setTimeout(function () { if (FX.confetti) FX.confetti(first ? 50 : 24); }, swarm ? 500 : 0);
    settle();
  }
  function undo() {
    if (!hist.length || mode === 'won') return;
    finishAnim();
    st = hist.pop(); undos++; marks = null; hintKey = null;
    after(null, true); say('Took back a tap.'); save();
  }
  function retry() { finishAnim(); start(lv.id); say('A fresh picnic. ' + lv.tip); }
  function hint() {
    if (mode !== 'play') return;
    finishAnim();
    var h = P.hint(st);
    if (!h) { say('No way to clear it from here. Undo or Retry.'); return; }
    hintKey = h; paintNests(); say('Try the ' + name(h) + ' nest.');
  }

  $('undo').addEventListener('click', undo);
  $('retry').addEventListener('click', retry);
  $('hint').addEventListener('click', hint);
  pnNext.addEventListener('click', function () { start(lv.id + 1); });
  pnAgain.addEventListener('click', function () { start(lv.id); });
  $('b-how').addEventListener('click', function () { var d = $('howto'); d.open = true; d.scrollIntoView({ block: 'nearest' }); });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (/^[1-9]$/.test(k)) { var c = cols()[+k - 1]; if (c) { tap(c.key); e.preventDefault(); } }
    else if (k === 'u' || k === 'U') undo();
    else if (k === 'r' || k === 'R') retry();
    else if (k === 'h' || k === 'H') hint();
  });
  var rs = 0;
  window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { finishAnim(); size(); }, 120); });

  // Tests and the mocks read these.
  window.PicnicUI = { tap: tap, undo: undo, retry: retry, hint: hint, start: start, state: function () { return st; }, level: function () { return lv; }, mode: function () { return mode; } };

  var q = /[?&]level=(\d)/.exec(location.search);
  if (q && +q[1] <= sv.at) start(+q[1]);
  else start(sv.cur <= sv.at ? sv.cur : sv.at, sv.taps);
})();
