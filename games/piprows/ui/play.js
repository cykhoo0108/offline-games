// Pip Rows screens, part 3: the play screen. drive() runs the bots as far as they can go, then asks a person:
// roll, step 1 (white sum), step 2 (colour, roller only) or pass. Undo takes back the asker's own marks before the
// next roll. Pass the phone: a cover names who takes the phone, so each person answers on their own sheet.
(function (root) {
  'use strict';
  var R = root.PipRows, B = root.PipRowsBot, U = root.PipRowsUI, $ = U.$, doc = root.document;
  var ask = null;   // { kind: 'roll' | 'white' | 'colour' | 'pass', who }
  U.ev = [];        // effects to play after the next draw (piprows-fx.js)

  function botRnd(G, i) { return R.rng(G.seed, G.n, 100 + i); }
  function skill(i) { return U.isBot(i) ? U.S.G.players[i].bot : null; }
  function pushUndo(who) {
    var S = U.S;
    if (S.ux !== who) { S.undo = []; S.ux = who; }
    S.undo.push(JSON.stringify(S.G));
    if (S.undo.length > 4) S.undo.shift();
  }
  // Words for what a turn did, for the line under the sheet.
  function said(G) {
    var T = G.turn, out = [];
    if (!T) return '';
    G.players.forEach(function (p, i) {
      var w = T.white[i];
      if (R.tookWhite(T, i)) out.push(U.name(i) + ' ' + R.ROWS[w].name + ' ' + T.w);
    });
    if (T.colour) out.push(U.name(T.a) + ' ' + R.ROWS[T.colour.r].name + ' ' + T.colour.v);
    if (T.miss) out.push(U.name(T.a) + ' took a miss (\u22125)');
    R.ROWS.forEach(function (row, r) { if (T.wl[r] || T.cl[r]) out.push(row.name + ' locked'); });
    return out.length ? out.join(' · ') : 'Nobody crossed.';
  }

  // Run every bot step that needs no person; leave `ask` on the next person's step.
  function drive() {
    var S = U.S, G = S.G;
    for (var guard = 0; guard < 50; guard++) {
      if (G.over) { ask = null; return; }
      var T = G.turn;
      if (!T || T.ended) { ask = { kind: 'roll', who: G.a }; return; }
      if (T.step === 'white') {
        R.whiteWaiting(G).forEach(function (i) {
          var sk = skill(i);
          if (!sk) return;
          if (i === T.a) { var pl = B.plan(G, sk, botRnd(G, i)); T.bp = pl.colour; R.markWhite(G, i, pl.white); }
          else R.markWhite(G, i, B.white(G, i, sk, botRnd(G, i)));
        });
        var wait = R.whiteWaiting(G);
        if (wait.length) { ask = { kind: 'white', who: wait[0] }; return; }
        R.closeWhite(G);
        if (G.over) { S.last = said(G); continue; }
        continue;
      }
      if (T.step === 'colour') {
        if (T.colour === undefined) {
          if (skill(T.a)) { R.markColour(G, B.colour(G, skill(T.a), botRnd(G, T.a), T.bp !== undefined ? { colour: T.bp } : null)); continue; }
          ask = { kind: 'colour', who: T.a }; return;
        }
        if (skill(T.a)) { R.endTurn(G); S.last = said(G); U.ev.push({ k: 'turn', T: T }); continue; }
        ask = { kind: 'pass', who: T.a }; return;
      }
      ask = { kind: 'roll', who: G.a }; return;
    }
  }

  // The seat whose sheet is shown: the asker when a person, else you (solo) or whoever holds the phone.
  function shown() {
    var S = U.S;
    if (ask && !U.isBot(ask.who)) return ask.who;
    return S.mode === 'solo' ? 0 : S.holder;
  }
  function needCover() {
    var S = U.S;
    return S.mode === 'pass' && ask && ask.who !== S.holder && !(ask.kind === 'roll' && !S.G.turn);
  }
  function lit(G, who) {
    var L = [[], [], [], []], T = G.turn;
    if (!ask || ask.who !== who) return L;
    if (ask.kind === 'white') R.whiteRows(G, who).forEach(function (r) { L[r].push(R.index(r, T.w)); });
    if (ask.kind === 'colour') R.colourPicks(G).forEach(function (q) { L[q.r].push(R.index(q.r, q.v)); });
    return L;
  }
  function nextName(G) { return U.name((G.a + 1) % G.players.length); }

  U.render = function () {
    var S = U.S, G = S.G, T = G.turn;
    if (G.over) { U.end(); return; }
    if (needCover()) {
      $('cover-h').textContent = 'Pass to ' + G.players[ask.who].name;
      $('cover-p').textContent = ask.kind === 'white' ? 'Step 1: the white dice are ' + T.dice[0] + ' + ' + T.dice[1] + ' = ' + T.w + '.' : ask.kind === 'roll' ? 'Your roll next.' : 'Your step 2.';
      $('cover-go').textContent = 'I am ' + G.players[ask.who].name;
      $('cover').hidden = false;
      $('cover-go').focus();
    } else $('cover').hidden = true;
    var who = shown(), me = ask && ask.who === who && !U.isBot(who);
    S.view = who;
    $('bar-end').textContent = 'Turn ' + (G.n + 1);
    $('players').innerHTML = U.players(G, who, true);
    var dl = null;
    if (T && ask && ask.kind === 'white') dl = [0, 1];
    if (T && ask && ask.kind === 'colour') { dl = [0, 1]; R.colourPicks(G).forEach(function (q) { if (dl.indexOf(2 + q.r) < 0) dl.push(2 + q.r); }); }
    $('tray').innerHTML = U.tray(T ? T.dice : null, G.locked, dl);
    var step = '', whose = '', picks = '', acts = '', note = '', foot = '', missNew = false, nw = null;
    var you = S.mode === 'solo' ? 'You' : G.players[who].name;
    if (ask.kind === 'roll') {
      var rollerBot = U.isBot(G.a);
      step = rollerBot ? U.name(G.a) + ' rolls next.' : (S.mode === 'solo' ? 'Your roll.' : G.players[G.a].name + '\u2019s roll.');
      acts = (S.undo.length && S.ux === who ? '<button id="b-undo" class="btn" type="button">' + U.UNDO + ' Undo</button>' : '') +
        '<button id="b-go" class="btn primary wide" type="button">' + (rollerBot ? U.esc(U.name(G.a)) + ' rolls' : 'Roll') + '</button>';
    } else if (ask.kind === 'white') {
      step = '<span class="num">1</span><span>White dice <b>' + T.dice[0] + ' + ' + T.dice[1] + ' = ' + T.w + '</b>. ' + (who === T.a ? 'Anyone may cross ' + (T.w === 8 || T.w === 11 ? 'an ' : 'a ') + T.w + '.' : 'Take ' + (T.w === 8 || T.w === 11 ? 'an ' : 'a ') + T.w + '?') + '</span>';
      if (S.mode === 'pass') whose = '<b>' + U.esc(G.players[who].name) + '</b>, your sheet' + (who === T.a ? ' (you rolled)' : '');
      else if (who !== T.a) whose = '<b>' + U.esc(U.name(T.a)) + '</b> rolled. Your sheet.';
      R.whiteRows(G, who).forEach(function (r) { picks += '<button type="button" class="pick ' + R.ROWS[r].k + '" data-wr="' + r + '"><small>' + R.ROWS[r].name + '</small><b>' + T.w + '</b></button>'; });
      picks += '<button type="button" class="pick skip" data-wr="-1">Skip the white ' + T.w + '</button>';
    } else if (ask.kind === 'colour') {
      step = '<span class="num">2</span><span>' + (S.mode === 'solo' ? 'Your' : U.esc(G.players[who].name) + '\u2019s') + ' roll: one white + one colour. <b>Optional.</b></span>';
      R.colourPicks(G).forEach(function (q, k) {
        picks += '<button type="button" class="pick ' + R.ROWS[q.r].k + '" data-cp="' + k + '"><small>' + R.ROWS[q.r].name + ' ' + T.dice[q.wi] + '+' + q.c + '</small><b>' + q.v + '</b></button>';
      });
      var none = !R.rollerCrossed(G);
      picks += '<button type="button" class="pick skip' + (none ? ' warn' : '') + '" data-cp="-1">' + (none ? 'Skip: take a miss (\u22125)' : 'Done, no colour cross') + '</button>';
      if (S.undo.length && S.ux === who) acts = '<button id="b-undo" class="btn" type="button">' + U.UNDO + ' Undo</button>';
    } else if (ask.kind === 'pass') {
      var crossed = R.rollerCrossed(G);
      if (!crossed) {
        missNew = true; foot = 'Miss = \u22125 at the end';
        step = '<span class="num">2</span><span>White <b>' + T.w + '</b>. Nothing crossed this roll.</span>';
        note = '<div class="card-note" role="status">Miss! \u22125<small>' + (S.mode === 'solo' ? 'You' : U.esc(you)) + ' rolled and crossed nothing</small></div>';
      } else {
        step = '<span class="num">\u2713</span><span>Done. Pass the dice on.</span>';
        R.ROWS.forEach(function (row, r) {
          if (G.players[who].lk[r] && (T.wl[r] || T.cl[r])) note = '<div class="card-note good inline" role="status">' + row.name + ' locked! +1 cross<small>The ' + row.name + ' die is out. Nobody can cross ' + row.name + ' now.</small></div>';
        });
      }
      var c = T.colour;
      if (c) nw = { r: c.r, i: R.index(c.r, c.v) };
      else if (R.tookWhite(T, who)) nw = { r: T.white[who], i: R.index(T.white[who], T.w) };
      acts = (S.undo.length && S.ux === who ? '<button id="b-undo" class="btn" type="button">' + U.UNDO + ' Undo</button>' : '') +
        '<button id="b-go" class="btn primary" type="button">Pass to ' + U.esc(nextName(G)) + '</button>';
    }
    $('step').innerHTML = step;
    $('whose').innerHTML = whose;
    $('whose').hidden = !whose;
    var lockNew = -1;
    U.ev.forEach(function (e) { if (e.k === 'lock') lockNew = e.r; });
    $('sheet').innerHTML = U.sheet(G, who, { lit: lit(G, who), tap: me, nw: nw, missNew: missNew, foot: foot, stampNew: lockNew });
    $('sheet').setAttribute('aria-label', (S.mode === 'solo' && who === 0 ? 'Your' : G.players[who].name + '\u2019s') + ' sheet');
    $('note-on').innerHTML = note && note.indexOf('inline') < 0 ? note : '';
    $('said').innerHTML = (note.indexOf('inline') >= 0 ? note : '') + (ask.kind !== 'pass' && S.last ? '<span>' + U.esc(S.last) + '</span>' : '');
    $('picks').innerHTML = picks;
    $('picks').hidden = !picks;
    $('actions').innerHTML = acts;
    $('actions').className = 'actions' + (acts.split('<button').length - 1 < 2 ? ' one' : '');
    $('actions').hidden = !acts;
    $('daily-tag').hidden = !(S.daily && S.daily === R.dateKey());
    $('code-note').innerHTML = 'Code ' + G.code + (S.skill ? ' · Bots ' + S.skill[0].toUpperCase() + S.skill.slice(1) : '') + ' · Same code, same dice';
    if (U.fx) U.fx.after(U.ev);
    U.ev = [];
  };

  U.play = function () {
    U.show('v-play');
    drive();
    U.save();
    U.render();
  };
  function act(fn) { fn(); drive(); U.save(); U.render(); }

  // ---- what a person does ----
  function rollNow() {
    var S = U.S;
    act(function () { S.undo = []; S.ux = -1; S.last = ''; R.startTurn(S.G); U.ev.push({ k: 'roll' }); });
  }
  function crossed(G, who, before) {
    var p = G.players[who];
    for (var r = 0; r < 4; r++) {
      if (p.x[r].length > before[r]) U.ev.push({ k: 'cross', r: r, i: p.x[r][p.x[r].length - 1], who: who });
      if (G.locked[r] !== before.lk[r] || (p.lk[r] && !before.plk[r])) U.ev.push({ k: 'lock', r: r });
    }
  }
  function snap(G, who) { var p = G.players[who]; var b = p.x.map(function (a) { return a.length; }); b.lk = G.locked.slice(); b.plk = p.lk.slice(); return b; }
  function white(r) {
    var S = U.S, who = ask.who, before = snap(S.G, who);
    act(function () { pushUndo(who); R.markWhite(S.G, who, r < 0 ? null : r); crossed(S.G, who, before); });
  }
  function colour(k) {
    var S = U.S, who = ask.who, before = snap(S.G, who), picks = R.colourPicks(S.G);
    act(function () {
      pushUndo(who);
      R.markColour(S.G, k < 0 ? null : { r: picks[k].r, v: picks[k].v });
      crossed(S.G, who, before);
      if (!R.rollerCrossed(S.G)) U.ev.push({ k: 'miss' });
    });
  }
  function pass() {
    var S = U.S;
    act(function () {
      R.endTurn(S.G); S.last = said(S.G); S.undo = []; S.ux = -1;
    });
  }
  function undo() {
    var S = U.S;
    if (!S.undo.length) return;
    act(function () { S.G = JSON.parse(S.undo.pop()); S.last = ''; });
    U.toast('Undone.');
  }
  // A tap on a row: the nearest lit box in it.
  function rowTap(row, x) {
    var boxes = row.querySelectorAll('.box.lit'), best = null, bd = 1e9;
    Array.prototype.forEach.call(boxes, function (b) {
      var rc = b.getBoundingClientRect(), d = Math.abs(rc.left + rc.width / 2 - x);
      if (d < bd) { bd = d; best = b; }
    });
    if (!best) return;
    var r = +best.dataset.r, i = +best.dataset.i;
    if (ask.kind === 'white') white(r);
    else if (ask.kind === 'colour') {
      var k = -1;
      R.colourPicks(U.S.G).forEach(function (q, j) { if (q.r === r && R.index(q.r, q.v) === i) k = j; });
      if (k >= 0) colour(k);
    }
  }

  $('sheet').addEventListener('click', function (e) {
    var row = e.target.closest('.row.tap');
    if (!row || !ask) return;
    var b = e.target.closest('.box.lit');
    if (b) { var rc = b.getBoundingClientRect(); rowTap(row, rc.left + rc.width / 2); }
    else rowTap(row, e.clientX);
  });
  $('picks').addEventListener('click', function (e) {
    var b = e.target.closest('.pick');
    if (!b || !ask) return;
    if (b.dataset.wr != null && ask.kind === 'white') white(+b.dataset.wr);
    else if (b.dataset.cp != null && ask.kind === 'colour') colour(+b.dataset.cp);
  });
  $('actions').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !ask) return;
    if (b.id === 'b-undo') undo();
    else if (b.id === 'b-go') { if (ask.kind === 'roll') rollNow(); else if (ask.kind === 'pass') pass(); }
  });
  $('players').addEventListener('click', function (e) { var b = e.target.closest('[data-pl]'); if (b) U.peek(+b.dataset.pl); });
  $('peek-x').addEventListener('click', function () { $('peek').classList.remove('show'); });
  $('peek').addEventListener('click', function (e) { if (e.target === $('peek')) $('peek').classList.remove('show'); });
  $('cover-go').addEventListener('click', function () { U.S.holder = ask.who; U.save(); U.render(); });
  $('new').addEventListener('click', function () { U.setup(); });
  doc.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
    if (e.key === 'Escape') { if ($('peek').classList.contains('show') || $('code-ov').classList.contains('show')) e.preventDefault(); $('peek').classList.remove('show'); $('code-ov').classList.remove('show'); return; }
    if (U.cur !== 'v-play' || !ask || !$('cover').hidden || $('peek').classList.contains('show')) return;
    var picks = doc.querySelectorAll('#picks .pick:not(.skip)');
    if (/^[1-8]$/.test(e.key) && picks[+e.key - 1]) { e.preventDefault(); picks[+e.key - 1].click(); }
    else if (e.key === 's' || e.key === 'S') { var sk = doc.querySelector('#picks .pick.skip'); if (sk) { e.preventDefault(); sk.click(); } }
    else if (e.key === 'u' || e.key === 'U') { if ($('b-undo')) { e.preventDefault(); undo(); } }
    else if (e.key === 'Enter' && e.target === doc.body) { var go = $('b-go'); if (go) { e.preventDefault(); go.click(); } }
  });
  U.ask = function () { return ask; };
  U.drive = drive;
})(typeof window !== 'undefined' ? window : globalThis);
