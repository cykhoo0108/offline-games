// Pip Porch screens, part 3: the card on the table (pass the phone, face to face), Wild timers, Pass to, the level
// change and the end of a talk (Stats, the Passport stamp, the Porch Lamp back).
(function (root) {
  'use strict';
  var ui = root.PorchUI, P = ui.P, $ = ui.$, esc = ui.esc, A = root.PorchArt.icon, FXP = root.PorchFx;
  var LVI = { 1: A.l1, 2: A.l2, 3: A.l3 };
  var W_S = root.PorchW.QUIET_S, ANSWER_S = 60;
  var quiet = { id: '', end: 0 }, ans = { key: '', end: 0 }, tick = 0;

  function seat(i, name) { return '<span class="seat"><i style="background:' + ui.SEAT[i % ui.SEAT.length] + '"></i>' + esc(name) + '</span>'; }
  function tag(lv, wild, cat) {
    return '<span class="lvtag">' + (wild ? A.w + 'Wild' : LVI[lv] + P.LEVELS[lv - 1].name) + (cat ? '<span class="ctag"> \u00b7 ' + esc(P.catName(cat)) + '</span>' : '') + '</span>';
  }
  function ring(left, all) {
    return '<div class="timer" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34"/><circle class="arc" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="' +
      (100 * left / all).toFixed(1) + ' 100"/></svg><b>' + Math.ceil(left) + '</b></div>';
  }
  function cardHTML(S, w) {
    var c = S.card, face = S.mode === 'face';
    if (c.t === 'end') return { cls: 'lv3 endc', html: tag(3) + '<p class="q">' + esc(P.endText(S.mode)) + '</p><p class="hint">The last card. Say it, or show it.</p><span class="corner" aria-hidden="true">' + A.l3 + '</span>' };
    var k = P.card(c.id);
    if (k.wild) {
      var left = quiet.id === c.id + S.seen && quiet.end ? Math.max(0, (quiet.end - Date.now()) / 1000) : W_S;
      return { cls: 'lvw wild', html: tag(0, true) + '<p class="q">' + esc(k.name) + '</p><p class="wtxt">' + esc(w.group ? k.group : k.text) + '</p>' +
        (k.kind === 'quiet' ? ring(left, W_S) : '') + '<p class="hint">You can skip this one too.</p><span class="corner" aria-hidden="true">' + A.w + '</span>' };
    }
    var hint = '';
    if (w.group) {
      var r = esc(w.asker);
      if (k.lv === 1) hint = (w.first ? r + ' goes first: guess what they will say. Then everyone' : 'Everyone') + ' guesses about ' + r + '. ' + r + ' says how close.';
      else if (w.about && !w.first) hint = r + ' listens. Everyone else answers.';
    } else if (k.lv === 1) hint = face ? 'Guess about the other. They say how close you were.' : esc(w.swap ? 'Guess about ' + w.asker + '.' : (w.both ? 'Both guess about ' + w.asker + '.' : w.answerer + ' guesses about ' + w.asker + '.')) + ' ' + esc(w.asker) + ' says how close it was.';
    var flag = w.both ? '<p class="flag">Both answer</p>' : w.swap ? '<p class="flag">Swap: someone new answers</p>' : '';
    var tm = ui.set.timer ? '<p class="hint tm" data-tm>' + ANSWER_S + ' s</p>' : '';
    if (w.first) flag = '<p class="flag">' + esc(w.asker) + ' goes first</p>';
    return { cls: 'lv' + k.lv, html: tag(k.lv, false, k.cat) + flag + '<p class="q">' + esc(k.text) + '</p>' + (hint ? '<p class="hint">' + hint + '</p>' : '') + tm + '<span class="corner" aria-hidden="true">' + LVI[k.lv] + '</span>' };
  }
  function turnLine(S, w) {
    if (!S.card || S.card.t === 'end') return 'Last card: ' + (S.mode === 'face' ? 'for both of you' : 'for everyone');
    var k = P.card(S.card.id);
    if (w.group) return seat(w.ask, w.asker) + (k.wild ? ' drew a <b class="wildw">Wild</b> card' : ' reads \u00b7 everyone ' + (k.lv === 1 ? 'guesses' : 'answers'));
    if (k.wild) return seat(w.ans, S.names[w.ans]) + ' drew a <b class="wildw">Wild</b> card';
    if (w.both) return seat(w.ask, w.asker) + ' and ' + seat(w.ans, S.names[w.ans]) + ' both answer';
    if (w.swap) return seat(w.ans, S.names[w.ans]) + ' picks who answers';
    return seat(w.ask, w.asker) + ' reads <span aria-hidden="true">\u2192</span><span class="sr">, then</span> ' + seat(w.ans, w.answerer) + ' answers';
  }

  function render(fx) {
    var S = ui.S, face = S.mode === 'face', w = P.who(S), c = S.card, end = c.t === 'end', k = end ? null : P.card(c.id);
    var lv = 'lv' + S.lv, v = $('v-talk');
    v.className = 'view talk ' + lv + (face ? ' face' : '');
    $('meta').className = 'meta ' + lv;
    $('steps').innerHTML = [1, 2, 3].map(function (i) {
      var st = i === S.lv ? 'on' : S.levels.indexOf(i) >= 0 ? 'done' : '';
      return '<button type="button" class="' + st + '" data-lv="' + i + '"' + (S.order ? ' disabled' : '') + ' aria-label="' + P.LEVELS[i - 1].name + (st === 'on' ? ', now' : '') + '"><i></i></button>';
    }).join('');
    $('steps').className = 'steps';
    var num = Math.min(S.n + 1, S.per[S.lv - 1]);
    $('meta-t').innerHTML = end ? '<b>Look Back</b> \u00b7 last card' : '<b>' + P.LEVELS[S.lv - 1].name + '</b> \u00b7 card ' + num + ' of ' + S.per[S.lv - 1] +
      (face && !k.wild ? ' \u00b7 ' + esc(w.swap ? 'swap' : w.both ? 'both answer' : w.answerer + ' answers') : '');
    $('turn').innerHTML = turnLine(S, w);
    // Group: the answer round under the card (done, now, still to come; the reader is marked).
    var rd = w.group && k && !k.wild;
    $('round').hidden = !rd;
    $('round').innerHTML = rd ? w.order.map(function (i, n) {
      return '<li class="' + (n < w.at ? 'done' : n === w.at ? 'now' : '') + (i === w.ask ? ' rd' : '') + '"' + (n === w.at ? ' aria-current="step"' : '') + '><i style="background:' + ui.SEAT[i % ui.SEAT.length] + '"></i>' +
        esc(S.names[i]) + (i === w.ask ? ' (reads)' : '') + '</li>';
    }).join('') : '';
    var h = cardHTML(S, w), cd = $('card');
    cd.className = 'tcard big ' + h.cls; cd.innerHTML = h.html;
    $('far').hidden = !face;
    if (face) { $('card2').className = 'tcard big ' + h.cls; $('card2').innerHTML = h.html; }
    var quietNow = k && k.wild && k.kind === 'quiet' && !(quiet.id === c.id + S.seen && quiet.end);
    $('b-next').textContent = end ? 'Finish' : quietNow ? 'Start ' + W_S + ' s' : rd && !w.last ? 'Next: ' + S.names[w.order[w.at + 1]] : rd ? 'Next card' : 'Next';
    $('b-skip').hidden = end; $('b-skip2').hidden = end;
    $('acts').className = 'acts' + (end ? ' one' : '');
    $('b-level').hidden = end;
    $('b-level').textContent = S.lv === 3 ? 'To the last card' : 'Next level';
    $('b-pass').hidden = !(S.mode === 'pass' && S.names.length > 2 && !end);
    // The answer timer starts on a new question card.
    var key = end || k.wild ? '' : c.id + ':' + S.seen + ':' + S.g;
    if (ui.set.timer && key && ans.key !== key) { ans.key = key; ans.end = Date.now() + ANSWER_S * 1000; }
    clocks();
    if (fx && FXP) {
      var els = face ? [cd, $('card2')] : [cd];
      FXP.deal(els, ui.backArt(), k && k.wild);
    }
  }
  ui.render.talk = function () { render(false); };

  // Both timers tick from the clock (Date.now), so a slow phone never runs them long.
  function clocks() {
    clearInterval(tick); tick = 0;
    var S = ui.S; if (!S || ui.view !== 'talk' && ui.view !== '') return;
    var run = function () {
      var now = Date.now(), any = false;
      if (ui.set.timer && ans.key) {
        var a = Math.max(0, Math.ceil((ans.end - now) / 1000));
        Array.prototype.forEach.call(document.querySelectorAll('[data-tm]'), function (el) { el.textContent = a ? a + ' s' : 'Time is up. No rush.'; });
        if (a) any = true;
      }
      if (quiet.end) {
        var q = Math.max(0, (quiet.end - now) / 1000);
        Array.prototype.forEach.call(document.querySelectorAll('#v-talk .timer'), function (t) {
          t.querySelector('b').textContent = q > 0 ? String(Math.ceil(q)) : '\u2713';
          t.querySelector('.arc').setAttribute('stroke-dasharray', (100 * q / W_S).toFixed(1) + ' 100');
        });
        if (q > 0) any = true; else if (!quiet.said) { quiet.said = 1; ui.toast('Quiet minute done.'); }
      }
      if (!any) { clearInterval(tick); tick = 0; }
    };
    run();
    tick = setInterval(run, 250);
  }

  function after(fx) {
    var S = ui.S;
    ui.save();
    if (S.done) { finish(); return; }
    if (S.pend === 'level') { ui.go('level'); if (FXP) FXP.level($('lv-big')); return; }
    if (ui.view !== 'talk') ui.show('talk');
    render(fx);
    var k = S.card.t === 'end' ? null : P.card(S.card.id);
    if (fx && k && k.wild && FXP) FXP.wild($('card'));
  }
  ui.next = function () {
    var S = ui.S; if (!S) return;
    var c = S.card, k = c && c.t !== 'end' ? P.card(c.id) : null;
    if (k && k.wild && k.kind === 'quiet' && !(quiet.id === c.id + S.seen && quiet.end)) {
      quiet = { id: c.id + S.seen, end: Date.now() + W_S * 1000 }; render(false); $('b-next').textContent = 'Next'; return;
    }
    quiet = { id: '', end: 0 }; ans.key = '';
    var was = S.seen;
    P.next(S);
    after(S.seen !== was || S.done || S.pend === 'level');   // Group: the same card going round the table is not dealt again
  };
  ui.skip = function () { if (!ui.S) return; quiet = { id: '', end: 0 }; ans.key = ''; P.skip(ui.S); after(true); };
  ui.nextLevel = function () { if (!ui.S) return; quiet = { id: '', end: 0 }; P.skipLevel(ui.S); after(true); };
  ui.pickLevel = function (lv) { if (!ui.S || ui.S.order) return; P.pick(ui.S, lv); after(true); };
  ui.newTalk = function () {
    var s = ui.set;
    ui.S = P.newTalk({ mode: s.mode === 'face' ? 'face' : 'pass', style: ui.style(), off: s.off, deck: s.deck, soft: s.soft, order: s.order, names: s.names, seed: (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0 });
    quiet = { id: '', end: 0 }; ans.key = '';
    after(true);
  };
  ui.resume = function () { if (!ui.S) return; after(false); };

  // ---- Level change
  ui.render.level = function () {
    var S = ui.S, nx = S.lv + 1, L = P.LEVELS;
    $('v-level').className = 'view lvchange lv' + nx;
    $('lv-was').innerHTML = LVI[S.lv] + esc(L[S.lv - 1].name) + ' done \u00b7 ' + S.n + (S.n === 1 ? ' card' : ' cards');
    $('lv-num').textContent = nx; $('lv-ic').innerHTML = LVI[nx];
    $('lv-name').textContent = L[nx - 1].name;
    $('lv-what').textContent = nx === 2 ? 'Share about you. Honest and warm.' : 'About this talk and each other. Close and kind.';
    $('lv-list').innerHTML = L.map(function (x) {
      var st = x.id < nx ? 'done' : x.id === nx ? 'on' : '';
      return '<li class="' + st + '">' + x.name + ' <small>' + x.what.toLowerCase() + '</small></li>';
    }).join('');
    var sh = P.short(S.deck, S.soft, S.off).filter(function (x) { return x.lv === nx; })[0];
    $('lv-short').hidden = !sh;
    $('lv-short').textContent = sh ? ui.shortLine(sh) : '';
    $('lv-soft').textContent = S.soft ? 'Soft mode is on: deep cards stay hidden.' : 'Soft mode is off: some cards go deep. Skip any of them.';
    $('b-lv-go').textContent = 'Start ' + L[nx - 1].name;
    $('b-lv-more').textContent = 'A few more ' + L[S.lv - 1].name;
  };
  ui.startLevel = function () { P.startLevel(ui.S); after(true); };
  ui.more = function () { P.more(ui.S); after(true); };

  // ---- The end: Stats (and so the Passport stamp), the Porch Lamp back.
  function finish() {
    var S = ui.S, sum = P.summary(S);
    ui.S = null; ui.save();
    var out = ui.record(S.mode === 'face' ? 'face' : 'pass', { cards: sum.cards, talks: 1 });
    show(out && out.link && out.link.stamp, sum);
  }
  function show(newStamp, sum) {
    var newLamp = !ui.set.lamp;
    ui.set.lamp = 1; ui.save();
    var inPass = false;
    try { inPass = !!(root.OGLink && root.OGLink.read(root.localStorage).stamps.porch); } catch (e) { inPass = false; }
    $('end-stamp').innerHTML = '<span class="stamp">' + root.PorchArt.stamp(108) + '</span>';
    $('end-new').innerHTML = newStamp ? 'New Passport stamp: <b>Pip Porch</b>' : inPass ? 'Your Pip Porch stamp is in the Passport.' : 'Thank you for talking.';
    $('end-unlock').hidden = !newLamp;
    $('end-unlock').innerHTML = '<span class="mini tcard cback"><span class="bk">' + A.cardback + '</span></span><span><b>Porch Lamp</b> card back<small>Turn it on in setup</small></span>';
    $('end-stats').innerHTML = sum ? '<li><b>' + sum.cards + '</b>cards</li><li><b>' + sum.levels + '</b>' + (sum.levels === 1 ? 'level' : 'levels') + '</li><li><b>' + sum.people + '</b>people</li>' : '';
    $('end-t').textContent = sum ? 'Talk done' : 'Journal stamp';
    ui.endKind = sum ? 'talk' : 'journal';
    $('b-again').textContent = sum ? 'New talk' : 'Back to the journal';
    ui.show('end');
    if (FXP && (newStamp || newLamp)) FXP.stamp($('end-stamp').firstChild);
  }
  ui.showEnd = show;

  // ---- Pass to (hold Next, or the Pass to someone link)
  ui.openPass = function () {
    var S = ui.S; if (!S || S.mode !== 'pass' || S.names.length < 3) return;
    var g = S.style === 'group', not = g ? S.ask : S.ans;
    $('pass-p').textContent = g ? 'Who reads the next card?' : 'Who answers the next card?';
    $('pass-list').innerHTML = S.names.map(function (n, i) {
      return i === not ? '' : '<button class="btn" type="button" data-to="' + i + '"><i style="background:' + ui.SEAT[i % ui.SEAT.length] + '"></i>' + esc(n) + '</button>';
    }).join('');
    $('pass').classList.add('show');
    var b = $('pass-list').querySelector('button'); if (b) b.focus();
  };
  ui.passTo = function (i) {
    $('pass').classList.remove('show');
    if (P.passTo(ui.S, i)) { ui.save(); ui.toast((ui.S.style === 'group' ? ui.S.names[i] + ' reads the next card.' : 'The next card goes to ' + ui.S.names[i] + '.')); }
    $('b-next').focus();
  };
})(typeof window !== 'undefined' ? window : globalThis);
