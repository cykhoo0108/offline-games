// Chinese Chess puzzles: the play screen. Your move is checked against the stored answer (xiangqi-puzzle.js); a
// good one gets their stored reply 400 ms later. A wrong move is played, the computer answers it (the game's own
// worker, Medium, 300 ms) so you see why, then both slide back. Hint, Retry, Show answer (after 3 wrong tries), the
// solved card with stars and the Passport stamp. Effects follow the app's Effects switch and reduced motion.
(function () {
  'use strict';
  var U = window.XQPUI, XP = window.XiangqiPuzzle, X = window.Xiangqi, B = window.XQPBoard;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), wrapEl = $('wrap'), stripEl = $('strip'), wonEl = $('won'), stampEl = $('stamp');
  var hintBtn = $('hint'), retryBtn = $('retry'), nextBtn = $('next'), showBtn = $('show');
  var V = B.mount(boardEl), main = $('scr-play');
  var REPLY_MS = 400, BACK_MS = 1200;
  var pz = null, s = null, daily = '', sel = -1, mk = {}, busy = false, seq = 0, worker = null, workerBad = false;

  function FXon() { return window.FX && FX.on(); }
  function still() { return !window.FX || !FX.on() || FX.reduced(); }
  function later(fn, ms) { var my = seq; setTimeout(function () { if (my === seq) fn(); }, ms); }
  function say(t) { $('say').textContent = t; }
  function strip(kind, html) {
    stripEl.hidden = !kind;
    stripEl.className = 'strip ' + (kind || '');
    if (kind) stripEl.innerHTML = html;
  }
  var ICON = {
    good: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    bad: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
    tip: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>'
  };
  function line(kind, b, rest, small) {
    return ICON[kind] + '<span><b>' + U.esc(b) + '</b> ' + U.esc(rest || '') + (small ? '<small>' + U.esc(small) + '</small>' : '') + '</span>';
  }

  // ---- drawing ----
  function generalInCheck() {
    var st = s.st;
    if (st.result) return st.result.winner === 'r' ? st.board.indexOf('k') : st.board.indexOf('K');
    return X.inCheck(st.board, st.turn) ? st.board.indexOf(st.turn === 'r' ? 'K' : 'k') : -1;
  }
  function render() {
    var st = s.st, last = st.moves[st.moves.length - 1];
    mk.sel = sel;
    mk.tgt = sel >= 0 && !busy ? X.targets(st, sel) : [];
    mk.last = last ? [last.f, last.t] : null;
    mk.check = generalInCheck();
    V.draw(st.board, mk);
    var n = XP.length(pz), left = s.left, pips = '';
    for (var i = 0; i < n; i++) pips += '<span class="pip' + (i < n - left ? ' used' : '') + '" aria-hidden="true"></span>';
    $('left').innerHTML = (pz.g === 'def' ? 'Safe moves to find: ' + left : 'Moves left: ' + left) + ' ' + pips;
    var stars = XP.stars(s);
    U.title(U.group(pz.g).name + ' \u00b7 #' + U.num(pz), U.stars(s.done ? stars : stars, '', stars + ' stars ' + (s.done ? '' : 'still to get')));
    hintBtn.disabled = busy || s.done || s.hints >= 2;
    retryBtn.disabled = busy || (!st.moves.length && !s.done);
    showBtn.hidden = !XP.canShow(s) || s.done;
    showBtn.disabled = busy;
    nextBtn.disabled = !s.done;
    nextBtn.classList.toggle('primary', s.done);
    boardEl.dataset.moves = String(st.moves.length);
    boardEl.dataset.state = s.done ? 'solved' : busy ? 'busy' : 'ready';
  }
  function goal(t) { $('goal-t').textContent = t; }

  // ---- start ----
  U.play = function (p, day) {
    seq++;
    pz = p; daily = day || ''; s = XP.start(pz); sel = -1; mk = {}; busy = false;
    // Pieces follow the game's look: Modern (and Paper-cut) draw the unit figures, every other look the characters.
    main.classList.toggle('modern', U.look() === 'modern' || U.look() === 'papercut');
    var bk = pz.src && pz.src.book;
    $('book').hidden = !bk;
    if (bk) {
      $('book').innerHTML = '<span class="seal" aria-hidden="true">\u53e4<br>\u8b5c</span>' + (pz.src.title ? '<p class="zh" lang="zh-Hant">' + U.esc(pz.src.title) + '</p>' : '') +
        (pz.src.en ? '<p class="en">' + U.esc(pz.src.en) + '</p>' : '') + '<p class="cr">From ' + U.esc(pz.src.book) + ', ' + U.esc(pz.src.year) + ' \u00b7 old print</p>';
    }
    $('src').textContent = pz.src === 'wk' ? 'Position from the wukong-xiangqi puzzle set (MIT licence, see Credits), proved again by our own solver.' :
      pz.src === 'gen' ? 'Found by our own computer in its own games, and proved by our solver.' : 'Proved by our own solver.';
    wonEl.hidden = true; stampEl.hidden = true; $('tools').hidden = false;
    goal(XP.goal(pz));
    strip(null);
    $('say-v').textContent = 'Tap a piece';
    U.screen('play');
    render();
    if (window.OGBack) OGBack.set(function () { seq++; U.backFromPlay(pz, daily); });
    if (FXon() && !FX.reduced()) { var g = $('goal'); g.classList.remove('in'); void g.offsetWidth; g.classList.add('in'); }
  };

  // ---- taps ----
  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.pt');
    if (!b) return;
    var i = +b.dataset.i;
    V.focus = i;
    tap(i);
  });
  boardEl.addEventListener('keydown', function (e) {
    var d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    var v = V.focus + d;
    if (v < 0 || v > 89 || (Math.abs(d) === 1 && Math.floor(v / 9) !== Math.floor(V.focus / 9))) return;
    V.focus = v; render(); V.pts[v].focus();
  });
  function tap(i) {
    if (busy || s.done || s.st.turn !== 'r') return;
    var p = s.st.board[i];
    if (sel >= 0 && X.targets(s.st, sel).indexOf(i) >= 0) { move(sel, i); return; }
    sel = p && X.side(p) === 'r' && sel !== i ? i : -1;
    if (sel < 0 && p && X.side(p) === 'b') $('say-v').textContent = 'You play Red';
    else $('say-v').textContent = sel >= 0 ? 'Now a marked point' : 'Tap a piece';
    render();
  }
  function move(f, t) {
    var x = s.st.board[t], before = s.st.moves.length, r = XP.play(s, f, t);
    sel = -1;
    if (!r.ok) { render(); return; }
    mk.hint = mk.hintT = -1; mk.arrows = []; mk.bad = -1;
    if (r.good) good(f, t, x, r);
    else wrong(f, t, before);
  }
  function took(m) { return m.x ? ' takes your ' + X.NAME[m.x.toLowerCase()] : ' goes to ' + B.where(m.t); }
  function good(f, t, x, r) {
    mk.good = t;
    busy = true;
    render(); V.slide(f, t, 220);
    if (x && window.FX && FXon()) FX.burst(V.pts[t], 8, 0.5);
    if (r.solved && !r.reply) { solved(); return; }
    var chk = X.inCheck(s.st.board, 'b');
    $('say-v').textContent = 'Their move\u2026';
    strip('good', line('good', chk ? 'Good move. Check!' : 'Good move.', '', pz.g === 'def' ? 'That stops the mate.' : ''));
    if (chk) shake(false);
    later(function () {
      var m = r.reply, before = s.st.board.slice();
      XP.reply(s, m);
      var mv = s.st.moves[s.st.moves.length - 1];
      mk.good = -1; mk.arrows = [[f, t, 'you'], [m[0], m[1], 'them']];
      busy = false;
      render(); V.slide(m[0], m[1], 240);
      var who = 'Their ' + X.NAME[before[m[0]].toLowerCase()] + (mv.x ? ' takes your ' + X.NAME[mv.x.toLowerCase()] : ' goes to ' + B.where(m[1])) + '.';
      if (r.solved) { strip('good', line('good', 'Safe.', who, 'Their mate is gone.')); solved(); return; }
      $('say-v').textContent = 'Your turn';
      goal('Red to move. Mate in ' + s.left + (s.left > 1 ? ' more.' : ' more.'));
      strip('good', line('good', chk ? 'Good move. Check!' : 'Good move.', who, s.left === 1 ? 'One more move mates.' : s.left + ' more moves mate.'));
      say(who + ' ' + s.left + ' to go.');
    }, REPLY_MS + 220);
  }

  // A wrong move: the computer answers, you see why, then both go back.
  function wrong(f, t, before) {
    busy = true; mk.bad = t;
    render(); V.slide(f, t, 220);
    $('say-v').textContent = 'Their move\u2026';
    var first = s.wrong === 1;
    ask(function (m) {
      var words = 'Their general gets away.';
      if (m && X.targets(s.st, m[0]).indexOf(m[1]) >= 0) {
        var p = s.st.board[m[0]];
        X.move(s.st, m[0], m[1]);
        var mv = s.st.moves[s.st.moves.length - 1];
        mk.arrows = [[f, t, 'you'], [m[0], m[1], 'them']];
        if (s.st.result && s.st.result.winner === 'b') words = 'Now they mate you.';
        else if (pz.g === 'def') words = 'Their mate still comes.';
        else if (mv.x) words = 'Their ' + X.NAME[p.toLowerCase()] + took(mv) + '.';
        render(); V.slide(m[0], m[1], 240);
        if (s.st.result && s.st.result.winner === 'b' && window.FX && FXon()) FX.badge(boardEl, 'Checkmate', { place: 'over', ms: 800 });
      }
      $('say-v').textContent = 'Going back\u2026';
      strip('bad', line('bad', 'Not this one.', words, 'The board slides back in a moment.' + (first ? ' One star lost.' : '')));
      say('Not this one. ' + words);
      shake(true);
      later(function () {
        var moved = s.st.moves.slice(before).reverse();
        XP.back(s, before);
        mk.bad = -1; mk.arrows = [];
        busy = false;
        render();
        moved.forEach(function (mv) { V.slide(mv.t, mv.f, 260); });
        $('say-v').textContent = 'Try again';
        if (XP.canShow(s)) strip('tip', line('tip', 'Stuck?', 'Show answer plays it for you.', 'It counts as solved, with no stars.'));
      }, BACK_MS);
    });
  }
  function shake(soft) {
    if (still()) return;
    wrapEl.classList.remove('shake', 'nudge'); void wrapEl.offsetWidth; wrapEl.classList.add(soft ? 'nudge' : 'shake');
  }
  // The computer's answer to a wrong move (the game's worker; on the page if it cannot start).
  function ask(cb) {
    var my = seq, id = Math.random(), moves = s.st.moves.map(function (m) { return [m.f, m.t]; });
    var done = function (m) { if (my === seq) setTimeout(function () { if (my === seq) cb(m); }, 120); };
    if (s.st.result) { done(null); return; }
    if (!worker && !workerBad && typeof Worker !== 'undefined') {
      try { worker = new Worker('xiangqi-worker.js'); worker.onerror = function () { workerBad = true; worker = null; }; } catch (e) { workerBad = true; }
    }
    if (worker) {
      var t0 = setTimeout(function () { worker.onmessage = null; here(); }, 2500);
      worker.onmessage = function (e) { if (e.data.id !== id) return; clearTimeout(t0); done(e.data.m); };
      worker.postMessage({ id: id, moves: moves, fen: pz.fen, level: 'medium', ms: 300 });
    } else here();
    function here() { setTimeout(function () { var r = X.think(X.replay(moves, pz.fen), { level: 'medium', ms: 300 }); done(r && [r.f, r.t]); }, 30); }
  }

  // ---- buttons ----
  hintBtn.addEventListener('click', function () {
    if (busy || s.done) return;
    var h = XP.hint(s);
    if (!h) return;
    sel = -1;
    mk.hint = h.f; mk.hintT = h.t; mk.arrows = h.t >= 0 ? [[h.f, h.t, 'hintc']] : [];
    strip('tip', line('tip', 'Hint:', h.t >= 0 ? 'move this ' + X.NAME[s.st.board[h.f].toLowerCase()] + '. The dot is where it goes.' : 'move this ' + X.NAME[s.st.board[h.f].toLowerCase()] + '.', 'Each hint costs a star.'));
    $('say-v').textContent = 'Hint ' + h.level + ' of 2';
    say('Hint: move the ' + B.name(s.st.board[h.f]) + ' on ' + B.where(h.f) + (h.t >= 0 ? ' to ' + B.where(h.t) : '') + '.');
    render();
    if (window.FX && FXon()) FX.pop(V.pts[h.f].querySelector('.pc'), 0.1);
  });
  retryBtn.addEventListener('click', function () {
    if (busy) return;
    seq++;
    var was = s.done;
    s = XP.retry(s); sel = -1; mk = {};
    if (was) { s.wrong = 0; s.hints = 0; s.shown = false; }   // a solved puzzle played again starts clean; best stars stay
    wonEl.hidden = true; stampEl.hidden = true; $('tools').hidden = false;
    goal(XP.goal(pz)); strip(null); $('say-v').textContent = 'Tap a piece';
    render();
  });
  showBtn.addEventListener('click', function () {
    if (busy || s.done) return;
    var moves = XP.answer(s), k = 0;
    busy = true; sel = -1; mk = {};
    strip('tip', line('tip', 'The answer:', 'watch it play.', ''));
    (function step() {
      if (k >= moves.length) { busy = false; s.done = true; solved(); return; }
      var m = XP.mv(moves[k++]);
      X.move(s.st, m[0], m[1]);
      if (k % 2) s.left = Math.max(0, s.left - 1);
      mk.arrows = [[m[0], m[1], k % 2 ? 'you' : 'them']];
      render(); V.slide(m[0], m[1], 300);
      later(step, still() ? 500 : 900);
    })();
  });
  nextBtn.addEventListener('click', function () { if (s.done) U.play(XP.next(U.LIST, pz, U.save), ''); });

  // ---- solved ----
  function solved() {
    s.done = true; busy = false;
    var stars = XP.stars(s), dk = U.days(), mate = s.st.result && s.st.result.winner === 'r';
    U.save = XP.solve(U.save, pz.id, stars, daily && daily === dk.today ? dk.today : '', dk.yesterday);
    U.write();
    try {
      if (window.Stats) Stats.record('xiangqi-puzzle', { result: s.shown ? 'end' : 'win', daily: !!daily, level: pz.g,
        extra: { stars: stars, hints: s.hints, wrong: s.wrong, shown: s.shown ? 1 : 0 } });
    } catch (e) { /* stats are extra */ }
    goal(pz.g === 'def' ? 'Safe. Solved!' : mate ? (s.st.result.reason === 'stalemate' ? 'No move left. Solved!' : 'Checkmate. Solved!') : 'Solved!');
    $('say-v').textContent = '';
    mk.good = -1;
    render();
    if (mate && window.FX && FXon()) { FX.badge(boardEl, s.st.result.reason === 'stalemate' ? 'Stuck!' : 'Checkmate', { place: 'over', ms: 1100 }); FX.vibrate(30); shake(false); }
    var used = [s.wrong ? s.wrong + (s.wrong === 1 ? ' wrong move' : ' wrong moves') : 'no wrong move', s.hints ? s.hints + (s.hints === 1 ? ' hint' : ' hints') : 'no hint'];
    var mv = XP.length(pz), what = s.shown ? 'Answer shown: counts as solved, no stars.' : mv + (mv === 1 ? ' move, ' : ' moves, ') + used.join(', ') + '.';
    later(function () {
      wonEl.hidden = false; $('tools').hidden = true; strip(null);
      wonEl.innerHTML = '<h2>' + (pz.g === 'def' ? 'Safe' : 'Checkmate') + '</h2><div class="st-row">' + U.stars(stars, 'big', stars + ' of 3 stars') + '</div><p>' + U.esc(what) + '</p>' +
        '<div class="row"><button class="btn" type="button" id="w-list">List</button><button class="btn" type="button" id="w-again">Retry</button>' +
        '<button class="btn primary" type="button" id="w-next">Next puzzle</button></div>';
      $('w-list').onclick = function () { seq++; U.backFromPlay(pz, daily); };
      $('w-again').onclick = function () { retryBtn.click(); };
      $('w-next').onclick = function () { nextBtn.click(); };
      var t = XP.totals(U.save, U.LIST);
      stampEl.hidden = s.shown;
      stampEl.innerHTML = stamp(U.days().today) + '<div><b>Passport stamp</b><span>Chinese Chess, Two players page. A solved puzzle counts as a day of Chinese Chess.</span>' +
        '<span class="tk"><i>' + t.solved + '</i> solved \u00b7 <i>' + t.stars + '</i> ' + (t.stars === 1 ? 'star' : 'stars') + ' in all</span></div>';
      if (!still()) { wonEl.classList.remove('pop'); void wonEl.offsetWidth; wonEl.classList.add('pop'); stampEl.classList.remove('thump'); void stampEl.offsetWidth; stampEl.classList.add('thump'); }
      say((pz.g === 'def' ? 'Safe. ' : 'Checkmate. ') + stars + ' of 3 stars. ' + what);
      $('w-next').focus({ preventScroll: true });
    }, mate && !still() ? 900 : 200);
  }
  function stamp(day) {
    var d = day.slice(8) + ' ' + ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][+day.slice(5, 7) - 1];
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2.5"/>' +
      '<circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2"/>' +
      '<text x="32" y="40" text-anchor="middle" fill="currentColor" class="sg">\u5e25</text>' +
      '<text x="32" y="17" text-anchor="middle" fill="currentColor" class="sl">PUZZLE</text>' +
      '<text x="32" y="55" text-anchor="middle" fill="currentColor" class="sl">' + d + '</text></svg>';
  }

  // ---- open: #p=<id> plays one, #g=<group> opens a type, else the list ----
  function route() {
    var h = /^#(p|g)=([a-z0-9-]+)$/.exec(location.hash);
    seq++;
    if (h && h[1] === 'p' && U.BY[h[2]]) U.play(U.BY[h[2]], '');
    else if (h && h[1] === 'g' && U.inGroup(h[2]).length) U.showTiles(h[2]);
    else U.showList();
  }
  // After js/app.js has run (it loads after this file), so the header's Back is ready for the first screen. v1.251.3: on
  // DOMContentLoaded, not a 0 ms timer, which could fire before app.js had run (deferred tags, tools/defer-meta.js).
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', route); else setTimeout(route, 0);
  window.addEventListener('hashchange', route);
  // For the browser test.
  window.XQPuzzleUI = { get s() { return s; }, get pz() { return pz; }, get busy() { return busy; } };
})();
