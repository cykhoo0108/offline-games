// Pip Delve screen: the room, the fight choice, the weapon row, health, run past, codes (Daily, Enter #, Share,
// ?p= links), Easy / Normal (asked before the first deal ever), save after every card, stats, sounds and the end panel. Rules: logic/core.js (window.Delve).
(function () {
  'use strict';
  var D = window.Delve, A = window.DelveArt, F = window.DelveFx;
  var KEY = 'og.pipdelve.v1';
  var $ = function (id) { return document.getElementById(id); };
  var roomEl = $('room'), choiceEl = $('choice'), hintEl = $('hint-line'), stackEl = $('stack'), metaEl = $('gear-meta');
  var hpEl = $('hp'), hpBar = hpEl.querySelector('.bar'), liveEl = $('live'), runBtn = $('run'), runWhy = $('run-why');
  var overlay = $('overlay'), modeOv = $('mode-ov'), codeOv = $('code-ov'), codeInput = $('code-input'), codeErr = $('code-err'), statusEl = $('status');
  var INTRO = 'Tap a card. Pick 3 of the 4; the last one stays.';
  var WHY = { twice: 'Not two rooms in a row', started: 'Already started', last: 'Last cards', over: 'Game over' };

  // Saved: { code, mode, daily (date key or null), moves, over, won, recorded, easy (for the next deal), row (wins in a row) }
  var S = null, G = null, sel = -1, ask = -1, toastTimer = 0;

  function sound(n, o) { if (window.SFX) SFX.play(n, o); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (!s || !D.parseCode(s.code) || !Array.isArray(s.moves)) return null;
      s.mode = s.mode === 'easy' ? 'easy' : 'normal';
      var g = D.replay(s.code, s.mode, s.moves);
      s.moves = g.moves.slice();   // drop anything that does not replay
      s.over = g.over; s.won = g.won; s.row = +s.row || 0;
      G = g;
      return s;
    } catch (e) { return null; }
  }
  function started() { return S && !S.over && S.moves.length > 0; }

  // daily: today's date key, or none; dmode: the daily's mode ('easy' for Daily, 'normal' for Hard Daily).
  function start(code, daily, dmode) {
    var keep = S || { easy: false, row: 0 };
    var mode = daily ? (dmode === 'normal' ? 'normal' : 'easy') : keep.easy ? 'easy' : 'normal';
    G = D.newGame(code, mode);
    S = { code: G.code, mode: mode, daily: daily || null, moves: [], over: false, won: false, recorded: false, easy: !!keep.easy, row: keep.row || 0 };
    sel = -1; ask = -1;
    overlay.classList.remove('show');
    save();
    render(true);
    say('A new dungeon: ' + G.code + (daily ? (mode === 'easy' ? ', the Daily on Easy rules: 28 health, no monster Kings or Aces' : ', Hard Daily on Normal rules') : mode === 'easy' ? ', Easy' : '') + '.', roomWords());
  }
  // Stats keep Daily and Hard Daily apart from Easy and Normal (best score per level).
  function level() { return S.daily ? (S.mode === 'easy' ? 'daily' : 'dailyhard') : S.mode; }
  // A loss records no score: Best score is the best win (a loss score is 0 or less; review DELVE-3).
  function quit() { if (started() && window.Stats) Stats.record('pipdelve', { result: 'loss', level: level() }); }

  // ---- words ----
  // The short news on screen; the same plus the room's cards for screen readers.
  function say(t, more) { liveEl.textContent = t; $('live-sr').textContent = t + (more ? ' ' + more : ''); }
  function roomWords() {
    return 'Room: ' + G.room.filter(function (c) { return c >= 0; }).map(A.label).join('; ') + '.';
  }
  function weaponWords() {
    if (G.weapon < 0) return 'No weapon';
    return 'Weapon ' + D.val(G.weapon) + (G.slain.length ? ', fights below ' + D.limit(G) : ', fresh');
  }

  // ---- drawing ----
  function render(dealt) {
    $('code').textContent = S.code;
    $('daily-tag').hidden = !S.daily;
    $('daily-tag').textContent = S.mode === 'easy' ? 'Daily' : 'Hard Daily';   // the Mode button says Easy or Normal
    $('room-n').textContent = String(G.rooms);
    $('mon-n').textContent = String(D.monstersLeft(G).length);
    $('deck-n').textContent = String(G.deck.length);
    var hp = Math.max(0, G.hp), pct = (100 * hp / G.max).toFixed(1) + '%';
    $('hp-fill').style.width = pct; $('hp-ghost').style.width = pct;
    $('hp-text').textContent = hp + ' / ' + G.max;
    hpEl.classList.toggle('low', hp > 0 && hp <= 5);
    hpEl.setAttribute('aria-valuenow', String(hp)); hpEl.setAttribute('aria-valuemax', String(G.max));
    hpEl.setAttribute('aria-valuetext', hp + ' of ' + G.max + ' health');
    // room
    roomEl.innerHTML = '';
    var fresh = [];
    G.room.forEach(function (c, i) {
      var el;
      if (c < 0) { el = document.createElement('div'); el.className = 'dc slot'; roomEl.appendChild(el); return; }
      el = document.createElement('button');
      el.type = 'button';
      el.className = A.cls(c) + (G.kept === i ? ' kept' : '') + (sel === i || ask === i ? ' sel' : '');
      el.innerHTML = A.face(c);
      el.dataset.slot = i;
      el.disabled = S.over;
      el.setAttribute('aria-label', (i + 1) + ': ' + A.label(c) + cost(c) + (G.kept === i ? ', kept from the last room' : ''));
      roomEl.appendChild(el);
      if (dealt && G.kept !== i) fresh.push(el);
    });
    if (dealt) F.deal(fresh);
    var pips = $('pips').children;
    for (var p = 0; p < 3; p++) pips[p].className = p < G.picks ? 'on' : '';
    $('pick-sr').textContent = G.picks + ' of 3 picked';
    // middle: the choice, the potion ask, or the hint line
    choiceEl.innerHTML = '';
    if (sel >= 0) fightChoice(G.room[sel]);
    else if (ask >= 0) potionAsk();
    choiceEl.hidden = sel < 0 && ask < 0;
    hintEl.hidden = !choiceEl.hidden;
    hintEl.textContent = S.over ? (G.won ? 'You made it out. Score ' + D.score(G) + '.' : 'Slain. Score ' + D.score(G) + '.') : INTRO;
    // weapon row
    stackEl.innerHTML = G.weapon >= 0 ? A.card(G.weapon) + G.slain.map(function (c) { return A.card(c); }).join('') : '<div class="dc slot"></div>';
    var last = G.slain.length ? G.slain[G.slain.length - 1] : -1;
    metaEl.innerHTML = G.weapon >= 0
      ? '<b>Weapon ' + D.val(G.weapon) + '</b>' + (last >= 0 ? 'Last slain ' + A.rank(last) + '<br><span class="chip">Fights below ' + D.val(last) + '</span>' : '<span class="chip">Fresh: fights any</span>')
      : '<b>No weapon</b>Bare hands<br><span class="chip dull">Pick a \u2666 to arm</span>';
    // run past
    var why = D.runWhy(G);
    runBtn.disabled = !!why;
    runWhy.hidden = !why;
    runWhy.textContent = WHY[why] || '';
    runBtn.setAttribute('aria-label', 'Run past room' + (why ? ': ' + (WHY[why] || '') : ''));
    // Mode: the button says this deal's mode; a switch made mid-deal shows under it until the next deal.
    var mb = $('opt-easy'), mn = $('mode-next'), easyNow = S.mode === 'easy';
    mb.textContent = easyNow ? 'Easy' : 'Normal';
    mb.setAttribute('aria-pressed', String(easyNow));
    mb.setAttribute('aria-label', 'Mode: ' + mb.textContent + '. Tap to switch');
    mn.hidden = !!S.easy === easyNow;
    mn.textContent = mn.hidden ? '' : (S.easy ? 'Easy' : 'Normal') + ' next';
  }
  function cost(c) {
    var k = D.kind(c);
    if (k === 'potion') { var h = D.heal(G, c); return G.potion ? ', no heal: one potion a room' : ', heals ' + h; }
    if (k === 'weapon') return '';
    return D.canWeapon(G, c) ? ', weapon: lose ' + D.damage(G, c, 'w') + ', bare hands: lose ' + D.val(c) : ', bare hands: lose ' + D.val(c);
  }
  function btn(text, small, cls, fn, off) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn' + (cls ? ' ' + cls : '');
    b.innerHTML = text + (small ? '<small>' + small + '</small>' : '');
    b.disabled = !!off;
    b.addEventListener('click', fn);
    choiceEl.appendChild(b);
    return b;
  }
  function fightChoice(c) {
    var can = D.canWeapon(G, c), dw = can ? D.damage(G, c, 'w') : 0;
    var w = btn('Weapon', can ? 'lose ' + dw : G.weapon < 0 ? 'no weapon' : 'only fights below ' + D.limit(G), can ? 'primary' : '', function () { act('p' + sel + 'w'); }, !can);
    w.id = 'fight-w';
    btn('Bare hands', 'lose ' + D.val(c), can ? '' : 'primary', function () { act('p' + sel + 'b'); }).id = 'fight-b';
    btn('Cancel', '', '', function () { sel = -1; render(); focusRoom(); }).id = 'fight-x';
  }
  function potionAsk() {
    var p = document.createElement('p');
    p.className = 'ask'; p.style.flexBasis = '100%'; p.style.margin = '0';
    p.textContent = 'Only the first potion of a room heals. Throw this one away?';
    choiceEl.appendChild(p);
    btn('Throw away', '', '', function () { act('p' + ask); }).id = 'potion-yes';
    btn('Keep it', '', 'primary', function () { ask = -1; render(); focusRoom(); }).id = 'potion-no';
  }
  function focusRoom() { var b = roomEl.querySelector('button.dc:not([disabled])'); if (b) b.focus(); }

  // ---- play ----
  function tap(i) {
    if (S.over) return;
    var c = G.room[i];
    if (c == null || c < 0) return;
    if (sel === i || ask === i) { sel = -1; ask = -1; render(); return; }
    sel = -1; ask = -1;
    var k = D.kind(c);
    sound('tap');
    if (k === 'monster') { sel = i; render(); var f = $(D.canWeapon(G, c) ? 'fight-w' : 'fight-b'); if (f) f.focus(); return; }
    if (k === 'potion' && G.potion) { ask = i; render(); var n = $('potion-no'); if (n) n.focus(); return; }
    act('p' + i);
  }
  function act(mv) {
    if (S.over || D.check(G, mv)) return;
    var i = mv === 'r' ? -1 : +mv[1], el = i >= 0 ? roomEl.querySelector('[data-slot="' + i + '"]') : null;
    var c = i >= 0 ? G.room[i] : -1;
    // the card flies to where it goes, from where it is now
    if (el) {
      var k = D.kind(c), to = k === 'potion' ? hpBar : (k === 'weapon' || mv[2] === 'w') ? stackEl : hpBar;
      F.fly(el, to, { scale: k === 'potion' || mv[2] === 'b' ? 0.4 : 1, fade: k === 'potion' || mv[2] === 'b' });
    }
    sel = -1; ask = -1;
    var r = D.apply(G, mv);
    S.moves = G.moves.slice();
    S.over = G.over; S.won = G.won;
    save();
    render(!!r.next);
    var t = '';
    if (r.kind === 'run') { t = 'You ran past the room.'; sound('flip'); }
    else if (r.kind === 'weapon') { t = 'Weapon ' + D.val(c) + ' picked up' + (r.old != null ? ', weapon ' + D.val(r.old) + ' dropped' : '') + '.'; sound('place'); }
    else if (r.kind === 'potion') {
      t = r.wasted ? 'Potion thrown away: one heal a room.' : 'Potion ' + D.val(c) + ': +' + r.heal + ' health.';
      if (r.heal > 0) { sound('heal'); F.float(hpBar, '+' + r.heal, true, G.hp / G.max); } else sound('place');
    } else {
      t = (r.how === 'w' ? 'Weapon' : 'Bare hands') + ' against ' + A.label(c).replace(/, .*/, '') + ': ' + (r.dmg ? 'lose ' + r.dmg + '.' : 'no harm.');
      if (r.dmg > 0) { sound('hit'); F.float(hpBar, '\u2212' + r.dmg, false, Math.max(0, G.hp) / G.max); F.shake(hpEl); } else sound('block');
    }
    if (r.next && r.kind !== 'run') { t += ' New room.'; sound('flip', { delay: 180 }); }
    say(t, (G.over ? '' : 'Health ' + Math.max(0, G.hp) + '. ') + (r.next ? roomWords() : ''));
    if (G.over) end();
    else if (el && !r.next) focusRoom();
  }
  function end() {
    var score = D.score(G), prev = null;
    if (!S.recorded && window.Stats) {
      var sum = Stats.summary('pipdelve'), b = sum.best && sum.best[level()];
      prev = b && typeof b.score === 'number' && b.score > 0 ? b.score : null;   // older builds kept loss scores
      S.row = G.won ? (S.row || 0) + 1 : 0;
      Stats.record('pipdelve', { result: G.won ? 'win' : 'loss', level: level(), score: G.won ? score : undefined, daily: !!S.daily && S.daily === D.dateKey(),
        extra: { rooms: G.rooms } });
    }
    S.recorded = true;
    save();
    sound(G.won ? 'win' : 'lose', { delay: 300 });
    var calm = F.calm();
    setTimeout(function () {
      showEnd(prev);
      if (G.won) {
        var newBest = prev == null || score > prev;
        if (!(newBest && window.BigWin && BigWin.show({ title: 'You made it out', sub: 'Score ' + score, art: 'crown', calm: calm })) && window.FX && FX.confetti) FX.confetti(40);
      }
    }, calm ? 0 : 650);
  }
  function showEnd(prev) {
    var score = D.score(G), bonus = D.bonus(G), left = D.monstersLeft(G);
    $('ov-title').textContent = G.won ? 'You made it out' : 'Slain in the dungeon';
    $('ov-how').textContent = G.won ? G.hp + ' health' + (bonus ? ' + ' + bonus + ' for the last potion' : '')
      : Math.min(0, G.hp) + ' health \u2212 ' + (Math.min(0, G.hp) - score) + ' for ' + left.length + (left.length === 1 ? ' monster' : ' monsters') + ' left';
    $('ov-score').textContent = String(score);
    var best = G.won ? (prev == null ? score : Math.max(prev, score)) : prev;
    $('ov-best').textContent = best == null ? 'No win yet' : best + (G.won && prev != null && score > prev ? ' (new best!)' : '');
    $('ov-streak').textContent = S.row + (S.row === 1 ? ' win' : ' wins') + ' in a row';
    $('ov-code').textContent = S.code + (S.daily ? (S.mode === 'easy' ? ' Daily' : ' Hard Daily') : S.mode === 'easy' ? ' Easy' : '');
    overlay.classList.add('show');
    $('ov-new').focus();
  }

  // ---- codes, share ----
  function playCode(code, daily, dmode) {
    var c = D.parseCode(code);
    if (!c) return false;
    if (S && S.code === c.code && !S.over && (!!daily === !!S.daily) && (!daily || S.mode === dmode)) { overlay.classList.remove('show'); return true; }
    if (started() && !window.confirm('Play deal ' + c.code + '? This dungeon will count as lost.')) return false;
    quit();
    start(c.code, daily, dmode);
    if (daily) toast(dmode === 'easy' ? 'Daily: Easy rules. It can be won.' : 'Hard Daily: Normal rules. It can be won.');
    return true;
  }
  // Today's deal in this mode: the first step the solver can win (logic/solve.js). Kept per day in DKEY; worked
  // out a few steps at a time so the screen never stops (Hard Daily can take a second on a phone).
  var DKEY = 'og.pipdelve.daily', finding = 0;
  function playDaily(mode) {
    var now = new Date(), day = D.dateKey(now), got = null, n = 0, job = ++finding;
    try { got = JSON.parse(localStorage.getItem(DKEY)); } catch (e) { /* none */ }
    if (!got || got.day !== day) got = { day: day };
    if (got[mode] && D.parseCode(got[mode])) { playCode(got[mode], day, mode); return; }
    statusEl.textContent = 'Finding today\u2019s ' + (mode === 'easy' ? 'Daily' : 'Hard Daily') + '\u2026';
    (function chunk() {
      if (job !== finding) return;
      var t0 = Date.now(), r = null;
      while (n < D.DAILY.steps && Date.now() - t0 < 40) { r = D.dailyTry(now, mode, n); if (r.won) break; n++; }
      if (!(r && r.won) && n < D.DAILY.steps) { setTimeout(chunk, 0); return; }
      got[mode] = r && r.won ? r.code : D.dailyHash(now, 0);
      try { localStorage.setItem(DKEY, JSON.stringify(got)); } catch (e) { /* storage full or blocked */ }
      statusEl.textContent = '';
      playCode(got[mode], day, mode);
    })();
  }
  function newRandom() {
    if (started() && !window.confirm('Start a new deal? This dungeon will count as lost.')) return;
    quit();
    start(D.randomCode());
  }
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 4000);
  }
  function share(text) {
    var url = new URL('./?p=' + S.code, location.href).href;
    if (navigator.share) { navigator.share({ title: 'Pip Delve ' + S.code, text: text, url: url }).catch(function () { /* cancelled */ }); return; }
    var all = text + ' ' + url, shown = function () { toast('Code ' + S.code + ' \u00b7 ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(function () { toast('Copied: ' + all); }, shown);
    else shown();
  }
  function setEasy() {
    S.easy = !S.easy;
    if (!S.moves.length && !S.over && !S.daily) { start(S.code); toast(S.easy ? 'Easy: 28 health, no monster Kings or Aces.' : 'Normal: the real rules.'); }
    else { save(); render(); toast((S.easy ? 'Easy' : 'Normal') + ' from the next deal.'); }
  }

  // ---- events ----
  roomEl.addEventListener('click', function (e) { var b = e.target.closest('button.dc'); if (b) tap(+b.dataset.slot); });
  runBtn.addEventListener('click', function () { if (!D.check(G, 'r')) act('r'); });
  $('new').addEventListener('click', function () { if (S.over) start(D.randomCode()); else newRandom(); });
  $('daily').addEventListener('click', function () { playDaily('easy'); });
  $('daily-hard').addEventListener('click', function () { playDaily('normal'); });
  $('opt-easy').addEventListener('click', setEasy);
  $('ov-new').addEventListener('click', function () { start(D.randomCode()); });
  $('ov-close').addEventListener('click', function () { overlay.classList.remove('show'); });
  $('ov-share').addEventListener('click', function () {
    share((G.won ? 'I made it out of Pip Delve deal ' : 'I was slain in Pip Delve deal ') + S.code + (S.daily ? (S.mode === 'easy' ? ' (Daily, Easy)' : ' (Hard Daily)') : S.mode === 'easy' ? ' (Easy)' : '') + ' with a score of ' + D.score(G) + '. Can you beat it?');
  });
  $('share').addEventListener('click', function () { share('Play Pip Delve deal ' + S.code + ' with me.'); });
  $('enter').addEventListener('click', function () {
    codeInput.value = ''; codeErr.textContent = ''; codeInput.removeAttribute('aria-invalid');
    codeOv.classList.add('show'); codeInput.focus();
  });
  $('code-cancel').addEventListener('click', function () { codeOv.classList.remove('show'); });
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = D.parseCode(codeInput.value);
    if (!c) { codeErr.textContent = 'That is not a deal code. Use a number, like D-01234 or 1234.'; codeInput.setAttribute('aria-invalid', 'true'); codeInput.focus(); return; }
    codeOv.classList.remove('show');
    playCode(c.code, null);
  });
  window.addEventListener('pagehide', function () { if (S) save(); });
  document.addEventListener('og:exit', function () { if (S) save(); });
  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (codeOv.classList.contains('show')) { if (e.key === 'Escape') codeOv.classList.remove('show'); return; }
    if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (overlay.classList.contains('show')) { if (e.key === 'Escape') overlay.classList.remove('show'); return; }
    if (modeOv.classList.contains('show')) return;
    var k = e.key.toLowerCase(), done = true;
    if (k >= '1' && k <= '4') tap(+k - 1);
    else if (k === 'w' && sel >= 0) act('p' + sel + 'w');
    else if (k === 'b' && sel >= 0) act('p' + sel + 'b');
    else if (k === 'r' && sel < 0 && ask < 0) runBtn.click();
    else if (k === 'escape' && (sel >= 0 || ask >= 0)) { sel = -1; ask = -1; render(); focusRoom(); }
    else done = false;
    if (done) e.preventDefault();
  });

  // ---- start ----
  // ./?p=D-01234 opens that deal (works offline: the service worker ignores the query).
  S = load();
  var qs = new URLSearchParams(location.search), linked = D.parseCode(qs.get('p'));
  if (S) { render(false); say(S.over ? hintEl.textContent : 'Welcome back.', S.over ? '' : roomWords()); }
  if (linked) try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
  if (!S) {
    // The first deal ever: ask Easy or Normal first (review DELVE-2). No save yet means no deal was ever dealt.
    var first = function (easy) {
      modeOv.classList.remove('show');
      S = { easy: easy, row: 0 };
      start(linked ? linked.code : D.randomCode());
      focusRoom();
    };
    $('mode-easy').addEventListener('click', function () { first(true); });
    $('mode-normal').addEventListener('click', function () { first(false); });
    modeOv.classList.add('show');
    $('mode-easy').focus();
  } else if (linked) playCode(linked.code, null);
})();
