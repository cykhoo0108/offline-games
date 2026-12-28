// Chess puzzles: the play screen. Your move is checked against the stored answer (chess-puzzle.js); a good one gets
// their stored reply 400 ms later. A wrong move is played, the board shakes, the computer answers it (the game's own
// worker, Medium, 300 ms) so you see why, then both slide back. Hint, Retry, Show answer (after 3 wrong moves), a
// promotion box, the solved card (with the kind of mate for Mate in 1), stars and the Passport stamp.
// Effects follow the app's Effects switch and reduced motion.
(function () {
  'use strict';
  var U = window.CPZUI, CP = window.ChessPuzzle, C = window.Chess, B = window.CPZBoard;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('board'), wrapEl = $('wrap'), stripEl = $('strip'), wonEl = $('won'), stampEl = $('stamp');
  var hintBtn = $('hint'), retryBtn = $('retry'), nextBtn = $('next'), showBtn = $('show'), promoEl = $('promo'), promoRow = $('promo-row');
  var V = B.mount(boardEl), main = $('scr-play');
  var REPLY_MS = 400, BACK_MS = 1300;
  var pz = null, s = null, daily = '', sel = -1, mk = {}, busy = false, seq = 0, worker = null, workerBad = false, promoFor = null;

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
  function them() { return CP.SIDE[s.me === 'w' ? 'b' : 'w']; }
  function lastRec() { return s.g.moves[s.g.moves.length - 1]; }
  // A move's words: "Their rook takes your knight." / "Their queen goes to f3."
  function words(rec, who) {
    var x = rec.cap ? ' takes ' + (who === 'Their' ? 'your ' : 'their ') + B.NAME[rec.cap & 7] : rec.tk[0] === 'O' ? ' castles' : ' goes to ' + C.name(rec.to);
    return who + ' ' + B.NAME[rec.pc & 7] + x + '.';
  }

  // ---- drawing ----
  function targets(from) {
    var out = {}, cap = {}, p = s.g.pos;
    C.moves(s.g).forEach(function (m) {
      if (C.from(m) !== from) return;
      var fl = C.flag(m), t = C.to(m);
      out[t] = 1;
      if (p.b[t] || fl === 2) cap[t] = 1;
      if (fl >= 3) out[p.castle[(p.turn ? 2 : 0) + (fl === 4 ? 1 : 0)]] = 1;
    });
    return { tgt: out, cap: cap };
  }
  // The moves from -> to (more than one for a promotion). A castle: the king's end square or its rook.
  function movesTo(from, to) {
    var p = s.g.pos;
    return C.moves(s.g).filter(function (m) {
      if (C.from(m) !== from) return false;
      var fl = C.flag(m);
      if (fl >= 3) return C.to(m) === to || p.castle[(p.turn ? 2 : 0) + (fl === 4 ? 1 : 0)] === to;
      return C.to(m) === to;
    });
  }
  function render() {
    var g = s.g, last = lastRec(), tg = sel >= 0 && !busy ? targets(sel) : { tgt: {}, cap: {} };
    mk.sel = sel; mk.tgt = tg.tgt; mk.cap = tg.cap;
    mk.last = last ? [last.from, last.to] : null;
    mk.check = g.result && g.result.reason === 'checkmate' || (!g.result && C.inCheck(g.pos)) ? g.pos.king[g.pos.turn >> 3] : -1;
    V.draw(g.pos.b, mk);
    var n = CP.length(pz), left = s.left, pips = '';
    for (var i = 0; i < n; i++) pips += '<span class="pip' + (i < n - left ? ' used' : '') + '" aria-hidden="true"></span>';
    $('left').innerHTML = (pz.g === 'def' ? 'Safe moves to find: ' + left : 'Moves left: ' + left) + ' ' + pips;
    var stars = CP.stars(s);
    U.title(U.group(pz.g).name + ' \u00b7 #' + U.num(pz), U.stars(stars, '', stars + ' stars' + (s.done ? '' : ' still to get')));
    hintBtn.disabled = busy || s.done || s.hints >= 2;
    retryBtn.disabled = busy || (!g.moves.length && !s.done);
    showBtn.hidden = !CP.canShow(s) || s.done;
    showBtn.disabled = busy;
    nextBtn.disabled = !s.done;
    nextBtn.classList.toggle('primary', s.done);
    boardEl.dataset.moves = String(g.moves.length);
    boardEl.dataset.state = s.done ? 'solved' : busy ? 'busy' : 'ready';
  }
  function goal(t) { $('goal-t').textContent = t; }

  // ---- start ----
  U.play = function (p, day) {
    seq++;
    pz = p; daily = day || ''; s = CP.start(pz); sel = -1; mk = {}; busy = false; closePromo();
    V.flip = s.me === 'b';
    V.focus = 52;
    $('goal').classList.toggle('b', s.me === 'b');
    $('src').textContent = pz.src === 'li' ? 'Position from the Lichess puzzle database (CC0, see Credits), proved again by our own solver.' :
      'Found by our own computer in its own games, and proved by our solver.';
    wonEl.hidden = true; stampEl.hidden = true; $('tools').hidden = false;
    goal(CP.goal(pz));
    strip(null);
    $('say-v').textContent = 'Tap a piece';
    U.screen('play');
    render();
    if (window.OGBack) OGBack.set(function () { seq++; U.backFromPlay(pz, daily); });
    if (FXon() && !FX.reduced()) { var g = $('goal'); g.classList.remove('in'); void g.offsetWidth; g.classList.add('in'); }
  };

  // ---- taps ----
  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.sq');
    if (!b) return;
    var v = V.sqs.indexOf(b);
    V.focus = v;
    tap(V.sqAt(v));
  });
  boardEl.addEventListener('keydown', function (e) {
    var d = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    var v = V.focus + d;
    if (v < 0 || v > 63 || (Math.abs(d) === 1 && (v >> 3) !== (V.focus >> 3))) return;
    V.focus = v; render(); V.sqs[v].focus();
  });
  function mine(pc) { return pc && ((pc & 8) ? 'b' : 'w') === s.me; }
  function tap(sq) {
    if (busy || s.done || promoFor) return;
    var p = s.g.pos.b[sq];
    if (sel >= 0 && targets(sel).tgt[sq]) {
      var list = movesTo(sel, sq);
      if (list.length > 1 && C.promo(list[0])) { openPromo(list); return; }
      // A tap on your own rook while the king is picked is a castle only when that is a move; else pick the rook.
      if (list.length) { move(C.token(list[0])); return; }
    }
    sel = mine(p) && sel !== sq ? sq : -1;
    if (sel < 0 && p && !mine(p)) $('say-v').textContent = 'You play ' + CP.SIDE[s.me];
    else $('say-v').textContent = sel >= 0 ? 'Now a marked square' : 'Tap a piece';
    render();
  }
  function openPromo(list) {
    promoFor = list;
    var col = s.me === 'b' ? 8 : 0;
    promoRow.innerHTML = [5, 4, 3, 2].map(function (t) {
      return '<button class="btn" type="button" data-t="' + t + '" aria-label="' + B.NAME[t] + '">' + B.pieceSvg(t | col) + '</button>';
    }).join('');
    promoEl.hidden = false;
    $('say-v').textContent = 'Pick a piece';
    promoRow.querySelector('.btn').focus({ preventScroll: true });
  }
  function closePromo() { promoFor = null; promoEl.hidden = true; }
  promoRow.addEventListener('click', function (e) {
    var b = e.target.closest('.btn');
    if (!b || !promoFor) return;
    var m = promoFor.filter(function (x) { return C.promo(x) === +b.dataset.t; })[0];
    closePromo();
    if (m) move(C.token(m));
  });
  $('promo-x').addEventListener('click', function () { closePromo(); sel = -1; $('say-v').textContent = 'Tap a piece'; render(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && promoFor) { e.preventDefault(); e.stopPropagation(); $('promo-x').click(); } }, true);

  function move(tk) {
    var before = s.g.moves.length, r = CP.play(s, tk);
    sel = -1;
    if (!r.ok) { render(); return; }
    mk.hint = mk.hintT = -1; mk.arrows = []; mk.bad = -1;
    var rec = lastRec();
    if (r.good) good(rec, r);
    else wrong(rec, before);
  }
  function good(rec, r) {
    mk.good = rec.to;
    busy = true;
    render(); V.slide(rec.from, rec.to, 220);
    if (rec.cap && window.FX && FXon()) FX.burst(V.cell(rec.to), 8, 0.5);
    if (r.solved && !r.reply) { solved(); return; }
    var chk = C.inCheck(s.g.pos);
    $('say-v').textContent = 'Their move\u2026';
    strip('good', line('good', chk ? 'Good move. Check!' : 'Good move.', '', pz.g === 'def' ? 'That stops the mate.' : ''));
    if (chk) shake(true);
    later(function () {
      CP.reply(s, r.reply);
      var mv = lastRec(), who = words(mv, 'Their');
      mk.good = -1; mk.arrows = [[rec.from, rec.to, 'you'], [mv.from, mv.to, 'them']];
      busy = false;
      render(); V.slide(mv.from, mv.to, 240);
      if (r.solved) { strip('good', line('good', 'Safe.', who, 'Their mate is gone.')); solved(); return; }
      $('say-v').textContent = 'Your turn';
      goal(CP.SIDE[s.me] + ' to move. Mate in ' + s.left + ' more.');
      strip('good', line('good', chk ? 'Good move. Check!' : 'Good move.', who, s.left === 1 ? 'One more move mates.' : s.left + ' more moves mate.'));
      say(who + ' ' + s.left + ' to go.');
    }, REPLY_MS + 220);
  }

  // A wrong move: the board shakes, the computer answers, you see why, then both go back.
  function wrong(rec, before) {
    busy = true; mk.bad = rec.to;
    render(); V.slide(rec.from, rec.to, 220);
    $('say-v').textContent = 'Their move\u2026';
    var first = s.wrong === 1;
    shake(false);
    if (window.FX && FXon()) FX.vibrate(20);
    ask(function (tk) {
      var w = pz.g === 'def' ? 'Their mate still comes.' : 'Their king gets away.';
      if (s.g.result && s.g.result.reason === 'stalemate') w = 'That is stalemate: a draw, not a win.';
      else if (tk && C.play(s.g, tk)) {
        var mv = lastRec();
        mk.arrows = [[rec.from, rec.to, 'you'], [mv.from, mv.to, 'them']];
        if (s.g.result && s.g.result.reason === 'checkmate') w = 'Now they mate you.';
        else if (pz.g === 'def') w = 'Their mate still comes.';
        else if (mv.cap) w = words(mv, 'Their');
        render(); V.slide(mv.from, mv.to, 240);
        if (s.g.result && s.g.result.reason === 'checkmate' && window.FX && FXon()) FX.badge(boardEl, 'Checkmate', { place: 'over', ms: 800 });
      }
      $('say-v').textContent = 'Going back\u2026';
      strip('bad', line('bad', 'Not this one.', w, 'The board slides back in a moment.' + (first ? ' One star lost.' : '')));
      say('Not this one. ' + w);
      later(function () {
        var moved = s.g.moves.slice(before).reverse();
        CP.back(s, before);
        mk.bad = -1; mk.arrows = [];
        busy = false;
        render();
        moved.forEach(function (mv) { V.slide(mv.to, mv.from, 260); });
        $('say-v').textContent = 'Try again';
        if (CP.canShow(s)) strip('tip', line('tip', 'Stuck?', 'Show answer plays it for you.', 'It counts as solved, with no stars.'));
      }, BACK_MS);
    });
  }
  function shake(soft) {
    if (still()) return;
    wrapEl.classList.remove('shake', 'nudge'); void wrapEl.offsetWidth; wrapEl.classList.add(soft ? 'nudge' : 'shake');
  }
  // The computer's answer to a wrong move (the game's worker; on the page if it cannot start).
  function ask(cb) {
    var my = seq, id = Math.random(), moves = s.g.moves.map(function (m) { return m.tk; });
    var done = function (tk) { if (my === seq) setTimeout(function () { if (my === seq) cb(tk); }, 120); };
    if (s.g.result) { done(null); return; }
    if (!worker && !workerBad && typeof Worker !== 'undefined') {
      try { worker = new Worker('chess-worker.js'); worker.onerror = function () { workerBad = true; worker = null; }; } catch (e) { workerBad = true; }
    }
    if (worker) {
      var t0 = setTimeout(function () { worker.onmessage = null; here(); }, 2500);
      worker.onmessage = function (e) { if (e.data.id !== id) return; clearTimeout(t0); done(e.data.tk); };
      worker.postMessage({ id: id, start: pz.fen, moves: moves, level: 'medium', ms: 300 });
    } else here();
    function here() { setTimeout(function () { var r = C.think(C.replay(pz.fen, moves), { level: 'medium', ms: 300 }); done(r && r.tk); }, 30); }
  }

  // ---- buttons ----
  hintBtn.addEventListener('click', function () {
    if (busy || s.done) return;
    var h = CP.hint(s);
    if (!h) return;
    sel = -1;
    var nm = B.NAME[s.g.pos.b[h.f] & 7];
    mk.hint = h.f; mk.hintT = h.t; mk.arrows = h.t >= 0 ? [[h.f, h.t, 'hintc']] : [];
    strip('tip', line('tip', 'Hint:', h.t >= 0 ? 'move this ' + nm + '. The dot is where it goes.' : 'move this ' + nm + '.', 'Each hint costs a star.'));
    $('say-v').textContent = 'Hint ' + h.level + ' of 2';
    say('Hint: move the ' + nm + ' on ' + C.name(h.f) + (h.t >= 0 ? ' to ' + C.name(h.t) : '') + '.');
    render();
    if (window.FX && FXon()) FX.pop(V.cell(h.f).querySelector('.pc'), 0.1);
  });
  retryBtn.addEventListener('click', function () {
    if (busy) return;
    seq++;
    var was = s.done;
    s = CP.retry(s); sel = -1; mk = {}; closePromo();
    if (was) { s.wrong = 0; s.hints = 0; s.shown = false; }   // a solved puzzle played again starts clean; best stars stay
    wonEl.hidden = true; stampEl.hidden = true; $('tools').hidden = false;
    goal(CP.goal(pz)); strip(null); $('say-v').textContent = 'Tap a piece';
    render();
  });
  showBtn.addEventListener('click', function () {
    if (busy || s.done) return;
    var moves = CP.answer(s), k = 0;
    busy = true; sel = -1; mk = {};
    strip('tip', line('tip', 'The answer:', 'watch it play.', ''));
    (function step() {
      if (k >= moves.length) { busy = false; s.done = true; solved(); return; }
      var tk = moves[k++];
      C.play(s.g, tk);
      if (k % 2) s.left = Math.max(0, s.left - 1);
      var mv = lastRec();
      mk.arrows = [[mv.from, mv.to, k % 2 ? 'you' : 'them']];
      render(); V.slide(mv.from, mv.to, 300);
      later(step, still() ? 500 : 900);
    })();
  });
  nextBtn.addEventListener('click', function () { if (s.done) U.play(CP.next(U.LIST, pz, U.save), ''); });

  // ---- solved ----
  function solved() {
    s.done = true; busy = false;
    var stars = CP.stars(s), dk = U.days(), mate = s.g.result && s.g.result.reason === 'checkmate';
    U.save = CP.solve(U.save, pz.id, stars, daily && daily === dk.today ? dk.today : '', dk.yesterday);
    U.write();
    try {
      if (window.Stats) Stats.record('chess-puzzle', { result: s.shown ? 'end' : 'win', daily: !!daily, level: pz.g,
        extra: { stars: stars, hints: s.hints, wrong: s.wrong, shown: s.shown ? 1 : 0 } });
    } catch (e) { /* stats are extra */ }
    goal(pz.g === 'def' ? 'Safe. Solved!' : mate ? 'Checkmate. Solved!' : 'Solved!');
    $('say-v').textContent = '';
    mk.good = -1;
    render();
    if (mate && window.FX && FXon()) { FX.badge(boardEl, 'Checkmate', { place: 'over', ms: 1100 }); FX.vibrate(30); shake(true); }
    var used = [s.wrong ? s.wrong + (s.wrong === 1 ? ' wrong move' : ' wrong moves') : 'no wrong move', s.hints ? s.hints + (s.hints === 1 ? ' hint' : ' hints') : 'no hint'];
    var mv = CP.length(pz), what = s.shown ? 'Answer shown: counts as solved, no stars.' : mv + (mv === 1 ? ' move, ' : ' moves, ') + used.join(', ') + '.';
    var pat = pz.pat && CP.PATTERNS[pz.pat];
    later(function () {
      wonEl.hidden = false; $('tools').hidden = true; strip(null);
      wonEl.innerHTML = '<h2>' + (pz.g === 'def' ? 'Safe' : 'Checkmate') + '</h2>' + (pat ? '<span class="pat">' + U.esc(pat) + '</span>' : '') +
        '<div class="st-row">' + U.stars(stars, 'big', stars + ' of 3 stars') + '</div><p>' + U.esc(what) + '</p>' +
        '<div class="row"><button class="btn" type="button" id="w-list">List</button><button class="btn" type="button" id="w-again">Retry</button>' +
        '<button class="btn primary" type="button" id="w-next">Next puzzle</button></div>';
      $('w-list').onclick = function () { seq++; U.backFromPlay(pz, daily); };
      $('w-again').onclick = function () { retryBtn.click(); };
      $('w-next').onclick = function () { nextBtn.click(); };
      var t = CP.totals(U.save, U.LIST);
      stampEl.hidden = s.shown;
      stampEl.innerHTML = stamp(U.days().today) + '<div><b>Passport stamp</b><span>Chess, Two players page. A solved puzzle counts as a day of Chess.</span>' +
        '<span class="tk"><i>' + t.solved + '</i> solved \u00b7 <i>' + t.stars + '</i> ' + (t.stars === 1 ? 'star' : 'stars') + ' in all</span></div>';
      if (!still()) { wonEl.classList.remove('pop'); void wonEl.offsetWidth; wonEl.classList.add('pop'); stampEl.classList.remove('thump'); void stampEl.offsetWidth; stampEl.classList.add('thump'); }
      say((pz.g === 'def' ? 'Safe. ' : 'Checkmate. ') + (pat ? pat + '. ' : '') + stars + ' of 3 stars. ' + what);
      $('w-next').focus({ preventScroll: true });
    }, mate && !still() ? 900 : 200);
  }
  function stamp(day) {
    var d = day.slice(8) + ' ' + ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][+day.slice(5, 7) - 1];
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2.5"/>' +
      '<circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2"/>' +
      '<use href="#cp-n" x="19" y="18" width="26" height="26" fill="currentColor"/>' +
      '<text x="32" y="15" text-anchor="middle" fill="currentColor" class="sl">PUZZLE</text>' +
      '<text x="32" y="56" text-anchor="middle" fill="currentColor" class="sl">' + d + '</text></svg>';
  }

  // ---- open: #p=<id> plays one, #g=<group> opens a group, else the list ----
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
  window.CPZPuzzleUI = { get s() { return s; }, get pz() { return pz; }, get busy() { return busy; } };
})();
