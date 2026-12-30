// Pip Rows screens, part 6: at a table, a Player phone and the Host + Play phone (the host card on top, seat 1's
// sheet below). Show the roll gives turn n's dice from the code; step 1 for all, step 2 only on the roller's phone;
// the turn ends by itself. Lock chips for rows other people lock (they say it out loud). Undo goes back 8 steps.
(function (root) {
  'use strict';
  var R = root.PipRows, PT = root.PipRowsTable, U = root.PipRowsUI, $ = U.$, doc = root.document;
  var nw = null, stamp = -1;

  U.openTable = function () { if (U.S.mode === 'host') U.host(); else U.table(); };
  function an(w) { return w === 8 || w === 11 ? 'an ' : 'a '; }
  function live(P) { return P.turn && !P.turn.ended ? P.turn : null; }

  function record() {
    var S = U.S, P = S.T;
    if (S.rec || !root.Stats) return;
    S.rec = true;
    try {
      var me = PT.me(P);
      Stats.record('piprows', { result: 'end', level: 'table', score: PT.score(P),
        extra: { table: 1, turns: P.n, host: S.mode === 'hostplay' ? 1 : 0, locks: me.lk.reduce(function (s, x) { return s + x; }, 0), misses: me.miss } });
    } catch (e) { /* stats never break the game */ }
  }
  function tally(P) {
    var p = PT.me(P), h = '<caption>Your sheet</caption><thead><tr><th scope="col">Row</th><th scope="col">Crosses</th><th scope="col">Points</th></tr></thead><tbody>';
    R.ROWS.forEach(function (row, r) {
      h += '<tr><td><span class="sw" style="background:var(--' + row.k + ')"></span>' + row.name + '</td><td>' + p.x[r].length + (p.lk[r] ? ' + lock' : '') + '</td><td>' + R.rowPoints(p, r) + '</td></tr>';
    });
    h += '<tr><td>Misses</td><td>' + p.miss + '</td><td class="' + (p.miss ? 'neg' : '') + '">' + (p.miss ? '\u2212' + p.miss * R.MISS : '0') + '</td></tr>';
    return h + '<tr class="total"><td>Total</td><td></td><td>' + PT.score(P) + '</td></tr></tbody>';
  }

  U.table = function () {
    var S = U.S, P = S.T, T = live(P), me = PT.me(P), hp = S.mode === 'hostplay';
    U.show('v-table');
    var n = T ? T.n : P.n, w = U.tWho(n, P.names, P.size, P.seat);
    $('bar-end').textContent = P.over ? 'Game over' : 'Turn ' + (n + 1);
    $('t-card').className = 'hcard' + (hp ? '' : ' slim');
    $('t-card').innerHTML = U.tCard(P.code, P.names, P.size, PT.roller(n, P.size), P.seat);
    $('t-turn').className = 'turnline' + (w.mine && !P.over ? ' mine' : '');
    $('t-turn').innerHTML = P.over ? '<span class="who">Game over</span>' : T || !P.turn ? w.html : w.html.replace('<span class="tn">', '<span class="tn">Next \u00b7 ');
    var lit = null, L = [[], [], [], []], picks = '', step = '';
    if (T && T.step === 'white') {
      lit = [0, 1];
      PT.whiteRows(P).forEach(function (r) { L[r].push(R.index(r, T.w)); picks += '<button type="button" class="pick ' + R.ROWS[r].k + '" data-wr="' + r + '"><small>' + R.ROWS[r].name + '</small><b>' + T.w + '</b></button>'; });
      picks += '<button type="button" class="pick skip" data-wr="-1">Skip the white ' + T.w + '</button>';
      step = '<span class="num">1</span><span>White dice <b>' + T.dice[0] + ' + ' + T.dice[1] + ' = ' + T.w + '</b>. ' + (T.mine ? 'Anyone may cross ' + an(T.w) + T.w + '.' : 'Take ' + an(T.w) + T.w + '?') + '</span>';
    } else if (T && T.step === 'colour') {
      lit = [0, 1];
      PT.colourPicks(P).forEach(function (q, k) {
        L[q.r].push(R.index(q.r, q.v));
        if (lit.indexOf(2 + q.r) < 0) lit.push(2 + q.r);
        picks += '<button type="button" class="pick ' + R.ROWS[q.r].k + '" data-cp="' + k + '"><small>' + R.ROWS[q.r].name + ' ' + T.dice[q.wi] + '+' + q.c + '</small><b>' + q.v + '</b></button>';
      });
      var none = !PT.crossed(T);
      picks += '<button type="button" class="pick skip' + (none ? ' warn' : '') + '" data-cp="-1">' + (none ? 'Skip: take a miss (\u22125)' : 'Done, no colour cross') + '</button>';
      step = '<span class="num">2</span><span>Your roll: one white + one colour. <b>Optional.</b></span>';
    } else if (!P.over) {
      step = '<span>' + (hp ? 'Roll for the table, then say the check word.' : PT.needsWord(P) ? 'When the host rolls, type the <b>check word</b> it shows.' : 'Tap <b>Show the roll</b> when the host rolls.') + '</span>';
    }
    // Between rolls the last dice stay, faded, so a sheet that skipped by itself still saw them.
    var shownDice = T ? T.dice : P.turn ? P.turn.dice : null;
    $('t-tray').innerHTML = U.tray(shownDice, P.locked, lit);
    $('t-tray').classList.toggle('done', !T && !!shownDice);
    $('t-tray').hidden = P.over;
    var hn = T ? T.n : P.n - 1;
    $('t-hist').innerHTML = hp && hn >= 0 ? U.tHist(P, hn, P.size, P.names) : '';
    $('t-ckw').innerHTML = hp && hn >= 0 && !P.over ? U.tWord(P, hn) : '';
    $('t-ckw').hidden = !$('t-ckw').innerHTML;
    $('t-hist').hidden = !(hp && hn >= 0);
    $('t-step').innerHTML = step;
    $('t-sheet').innerHTML = U.sheet(P, 0, { lit: L, tap: !!T, nw: nw, stampNew: stamp });
    $('t-say').textContent = S.say || '';
    $('t-said').textContent = T ? '' : S.last || '';
    $('t-picks').innerHTML = picks;
    $('t-picks').hidden = !picks;
    var acts = S.undo.length ? '<button id="t-undo" class="btn" type="button">' + U.UNDO + ' Undo</button>' : '';
    if (P.over) acts += '<button id="t-again" class="btn primary" type="button">Same code, new sheet</button>';
    else if (!T) {
      // PR-01: a Player phone shows the roll only with the host's check word for this turn.
      if (PT.needsWord(P)) acts += '<input id="t-word" class="code-input word-in" type="text" inputmode="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="5" placeholder="Check word" aria-label="Check word from the host">';
      acts += '<button id="t-go" class="btn primary wide" type="button">' + (hp ? 'Roll' : 'Show the roll') + '</button>';
    }
    $('t-acts').innerHTML = acts;
    $('t-acts').className = 'actions' + (acts.split('<button').length - 1 < 2 ? ' one' : '') + (acts.indexOf('t-word') >= 0 ? ' worded' : '');
    $('t-acts').hidden = !acts;
    $('t-locks').innerHTML = U.tChips(P.locked, me.lk);
    $('t-lockbox').hidden = P.over;
    $('t-over').disabled = P.over || !!T;
    $('t-sure').hidden = true;
    var end = $('t-end');
    end.hidden = !P.over;
    $('t-tally').hidden = !P.over;
    if (P.over) {
      var why = P.why === 'locks' ? R.ROWS.filter(function (row, r) { return P.locked[r]; }).map(function (row) { return row.name; }).join(' and ') + ' locked'
        : P.why === 'misses' ? 'Your 4th miss' : 'A 4th miss at the table';
      end.innerHTML = '<h2>Game over</h2><p>' + why + '</p><p class="big">' + PT.score(P) + ' points</p><p>Read out your total. The most points wins.</p>';
      $('t-tally').innerHTML = tally(P);
      record();
    }
    nw = null; stamp = -1;
  };

  // What the turn just did, for the line under the sheet.
  function summary(P, U0) {
    var me = PT.me(P), out = [];
    if (U0.auto) out.push('No box for ' + an(U0.w) + U0.w);
    if (typeof U0.white === 'number' && U0.white >= 0) out.push(R.ROWS[U0.white].name + ' ' + U0.w);
    if (U0.colour) out.push(R.ROWS[U0.colour.r].name + ' ' + U0.colour.v);
    if (U0.miss) out.push('a miss (\u22125)');
    if (!out.length) out.push('skipped');
    R.ROWS.forEach(function (row, r) { if (me.lk[r] && (U0.wl[r] || U0.cl[r])) out.push(row.name + ' locked'); });
    return 'Turn ' + (U0.n + 1) + ': ' + out.join(' \u00b7 ');
  }
  function act(fn) {
    var S = U.S, P = S.T, before = JSON.stringify(P), lk = PT.me(P).lk.slice(), xs = PT.me(P).x.map(function (a) { return a.length; });
    var res = fn(P);
    if (!res) return false;
    S.undo.push(JSON.stringify({ T: JSON.parse(before), last: S.last, say: S.say || '' }));
    if (S.undo.length > 8) S.undo.shift();
    var me = PT.me(P), U0 = P.turn;
    S.say = '';
    for (var r = 0; r < 4; r++) {
      if (me.x[r].length > xs[r]) nw = { r: r, i: me.x[r][me.x[r].length - 1] };
      if (me.lk[r] && !lk[r]) { S.say = 'Say it: ' + R.ROWS[r].name + ' locked!'; stamp = r; }
    }
    if (U0 && U0.ended && res !== 'report') S.last = summary(P, U0);
    if (P.over && P.why === 'misses') S.say = 'Say it: 4 misses, game over!';
    U.save(); U.table();
    if (stamp >= 0 || (nw && me.lk[nw.r])) shake();
    return true;
  }
  function shake() {
    if (!(root.FX && root.FX.on() && !root.FX.reduced())) return;
    var sh = $('t-sheet'); sh.classList.remove('shake'); void sh.offsetWidth; sh.classList.add('shake');
  }
  function go() {
    var P = U.S.T, inp = $('t-word'), word = inp ? inp.value : null;
    if (PT.needsWord(P) && !PT.cleanWord(word)) {
      U.toast(String(word || '').trim() ? 'Not a check word. Ask the host for it again.' : 'Type the check word the host shows.');
      if (inp) inp.focus();
      return;
    }
    if (act(function (Q) { return PT.roll(Q, word); })) U.tumble($('t-tray'));
  }
  function white(r) { act(function (P) { return PT.markWhite(P, r < 0 ? null : r); }); }
  function colour(k) {
    act(function (P) { var q = PT.colourPicks(P); return PT.markColour(P, k < 0 ? null : { r: q[k].r, v: q[k].v }); });
  }
  function undo() {
    var S = U.S;
    if (!S.undo.length) return;
    var o = JSON.parse(S.undo.pop());
    S.T = o.T; S.last = o.last; S.say = o.say;
    U.save(); U.table(); U.toast('Undone.');
  }
  function rowTap(row, x) {
    var best = null, bd = 1e9;
    Array.prototype.forEach.call(row.querySelectorAll('.box.lit'), function (b) {
      var rc = b.getBoundingClientRect(), d = Math.abs(rc.left + rc.width / 2 - x);
      if (d < bd) { bd = d; best = b; }
    });
    if (!best) return;
    var P = U.S.T, T = live(P), r = +best.dataset.r, i = +best.dataset.i;
    if (!T) return;
    if (T.step === 'white') white(r);
    else PT.colourPicks(P).forEach(function (q, j) { if (q.r === r && R.index(q.r, q.v) === i) colour(j); });
  }

  $('t-sheet').addEventListener('click', function (e) {
    var row = e.target.closest('.row.tap');
    if (!row) return;
    var b = e.target.closest('.box.lit');
    if (b) { var rc = b.getBoundingClientRect(); rowTap(row, rc.left + rc.width / 2); } else rowTap(row, e.clientX);
  });
  $('t-acts').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 't-word') { e.preventDefault(); go(); }
  });
  $('t-picks').addEventListener('click', function (e) {
    var b = e.target.closest('.pick');
    if (!b) return;
    if (b.dataset.wr != null) white(+b.dataset.wr); else if (b.dataset.cp != null) colour(+b.dataset.cp);
  });
  $('t-acts').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 't-undo') undo();
    else if (b.id === 't-go') go();
    else if (b.id === 't-again') {
      var P = U.S.T;
      U.S = { mode: U.S.mode, T: PT.newTable(P.code, P.names ? { names: P.names, seat: 0 } : { size: P.size, seat: P.seat }), undo: [], rec: false, last: '' };
      U.save(); U.table();
    }
  });
  $('t-locks').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lk]');
    if (!b || b.classList.contains('own')) return;
    var r = +b.dataset.lk;
    if (act(function (P) { return PT.report(P, r) && 'report'; })) {
      var nb = $('t-locks').querySelector('[data-lk="' + r + '"]');
      if (nb) nb.focus();
      U.toast(R.ROWS[r].name + (U.S.T.locked[r] ? ' locked: the ' + R.ROWS[r].name + ' die is out' : ' open again'));
    }
  });
  $('t-over').addEventListener('click', function () { $('t-sure').hidden = false; $('t-sure-n').focus(); });
  $('t-sure-n').addEventListener('click', function () { $('t-sure').hidden = true; });
  $('t-sure-y').addEventListener('click', function () { act(PT.callEnd); });
  $('t-how').addEventListener('click', function () { U.how('v-table'); });
  $('t-new').addEventListener('click', function () { U.setup(); });
  doc.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
    if (U.cur === 'v-host') {
      if (e.key === 'Enter' && e.target === doc.body) { e.preventDefault(); $('h-next').click(); }
      return;
    }
    if (U.cur !== 'v-table') return;
    var picks = doc.querySelectorAll('#t-picks .pick:not(.skip)');
    if (/^[1-8]$/.test(e.key) && picks[+e.key - 1]) { e.preventDefault(); picks[+e.key - 1].click(); }
    else if (e.key === 's' || e.key === 'S') { var sk = doc.querySelector('#t-picks .pick.skip'); if (sk) { e.preventDefault(); sk.click(); } }
    else if (e.key === 'u' || e.key === 'U') { if ($('t-undo')) { e.preventDefault(); undo(); } }
    else if (e.key === 'Enter' && e.target === doc.body) { var g = $('t-go'); if (g) { e.preventDefault(); g.click(); } }
  });
})(typeof window !== 'undefined' ? window : globalThis);
