// The Passport's Phase 3 cards (v1.227.0, offline-apps-design/linked-games/phase3): the Weekly Tour (a trail of 5 stops,
// the 5 tasks with Go and a once-a-week swap), the Day streak (count, the last 7 days, freezes) and the Pip hint shop
// tile. Rules: js/link-week.js. Loads before js/passport-ui.js, whose draw() calls OGPassportWeek.draw(s, api).
// A task done since the last visit pops its tick; reduced motion or Effects off: shown still.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, doc = root.document;
  if (!L || !U || !L.weekOf || !doc.getElementById('pw-tour')) return;
  var $ = function (id) { return doc.getElementById(id); };
  var D = L.DATA, st = U.store(), DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], fresh = {};
  var RR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v3h3M4 13a8 8 0 0 0 14.6 4.5M20 20v-3h-3"/></svg>';
  var FLAME = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3c2 7 10 10 10 20a10 10 0 0 1-20 0c0-6 4-8 4-13 3 2 4 5 4 7 2-4 2-9 2-14z" fill="#e8763a" stroke="#8a3a14" stroke-width="1.6" stroke-linejoin="round"/><path d="M20 22c1 3 5 4 5 8a5 5 0 0 1-10 0c0-3 3-4 5-8z" fill="#f6c24a"/></svg>';
  var BULB = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 4a10 10 0 0 0-6 18v4h12v-4a10 10 0 0 0-6-18z" fill="#f6e6b0" stroke="#7a5a1c" stroke-width="1.8"/><path d="M13 30h10M14.5 33h7" stroke="#7a5a1c" stroke-width="2" stroke-linecap="round"/><circle cx="18" cy="15" r="3" fill="#d9a63a"/></svg>';
  U.ART.hint = BULB;
  var STOPS = [[30, 24], [88, 30], [146, 17], [204, 28], [252, 31]];
  function dayName(d) { var p = d.split('-'); return DAYS[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; }
  // Tour ticks since the last Passport visit (read before js/passport-ui.js moves the visit mark on).
  (function () {
    var seen = 0; try { seen = +st.getItem('og.link.pv') || 0; } catch (e) { seen = 0; }
    L.read(st).log.forEach(function (e) { if (e.k === 'tour' && e.s > seen) fresh[e.g] = 1; });
  })();

  function trail(w) {
    var walk = '', svg = '<svg class="pw-trail" viewBox="0 0 300 46" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="pw-path" d="M14 30 C50 6 70 40 110 24 S170 8 200 26 S260 40 284 20"/>';
    var done = w.rows.map(function (r) { return r.done; }).sort().reverse();   // stops fill left to right by count
    for (var k = 0; k < 5; k++) if (done[k]) walk += (walk ? ' L' : 'M') + STOPS[k][0] + ' ' + STOPS[k][1];
    if (walk) svg += '<path class="pw-walk" d="M14 30 L' + walk.slice(1) + '"/>';
    STOPS.forEach(function (p, k) {
      svg += '<circle class="pw-stop' + (done[k] ? ' on' : '') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="8"/>';
      if (done[k]) svg += '<path class="pw-tick" d="M' + (p[0] - 3.5) + ' ' + p[1] + 'l2.5 2.5 4.5-5"/>';
    });
    return svg + '<line class="pw-pole" x1="284" y1="8" x2="284" y2="34"/><path class="pw-flag' + (w.all ? ' on' : '') + '" d="M285 8h13l-4 5 4 5h-13z"/><text x="274" y="44">+' + D.TOUR_ALL + '</text></svg>';
  }
  function tour(s, api) {
    var w = L.weekOf(s), box = $('pw-tour'), PN = U.PAGE_NAME;
    box.innerHTML = '<div class="pw-head"><h2 id="pw-th">Weekly Tour</h2><span class="pw-left">Week ' + w.num + ' \u00b7 ' + U.plural(w.left, 'day', 'days') + ' left</span></div>' +
      trail(w) + '<ul class="pw-tasks" id="pw-tasks"></ul><p class="pw-foot' + (w.all ? ' all' : '') + '">' + U.ART.penny + '<span>' +
      (w.all ? 'All 5 done: +' + D.TOUR_ALL + ' Pennies. A new Tour comes on Monday.' : w.done + ' of 5 done. All 5: <b>+' + D.TOUR_ALL + '</b>. ' + (w.rr < 0 ? 'One swap a week (' + D.TOUR_RR + ').' : 'Swap used this week.')) + '</span></p>';
    var ul = $('pw-tasks');
    w.rows.forEach(function (r) {
      var li = doc.createElement('li'), many = r.n > 1, sub;
      li.className = (r.done ? 'done' : '') + (r.done && fresh[r.id] && !U.calm() ? ' fresh' : '');
      sub = r.done ? '<small>Done</small>' : (many ? '<span class="pw-bar" aria-hidden="true"><i style="width:' + Math.round(100 * r.p / r.n) + '%"></i></span><small>' + r.p + ' of ' + r.n + ' \u00b7 +' + D.TOUR_PAY + '</small>' : '<small>+' + D.TOUR_PAY + '</small>');
      li.innerHTML = '<span class="pw-pg">' + U.esc(PN[r.page] === 'Two players' ? 'Two' : PN[r.page]) + '</span><span class="rw-t"><b>' + U.esc(r.text) + '</b>' + sub + '</span>' +
        (r.done ? '<span class="pw-done">\u2713 +' + D.TOUR_PAY + '</span>' : '<a class="btn" href="../games/' + r.go + '/">Go</a>');
      li.setAttribute('aria-label', PN[r.page] + ': ' + r.text + ', ' + (r.done ? 'done' : many ? r.p + ' of ' + r.n : 'not done'));
      if (!r.done) {
        var b = doc.createElement('button');
        b.type = 'button'; b.className = 'pw-rr'; b.innerHTML = RR + D.TOUR_RR;
        b.disabled = !w.canRr;
        b.setAttribute('aria-label', 'Swap this task for another ' + PN[r.page] + ' task, ' + D.TOUR_RR + ' Pennies' + (w.rr >= 0 ? ' (used this week)' : ''));
        b.addEventListener('click', function () {
          var x = L.reroll(st, r.k);
          api.say(x.ok ? 'Swapped. New task: ' + L.weekOf(L.read(st)).rows[r.k].text + '.' : x.why === 'used' ? 'One swap a week. More on Monday.' : x.why === 'coins' ? 'Not enough Pennies.' : 'Could not swap it.');
          api.draw();
          var nb = $('pw-tasks') && $('pw-tasks').children[r.k]; if (nb && nb.querySelector('a')) nb.querySelector('a').focus();
        });
        li.appendChild(b);
      }
      ul.appendChild(li);
    });
  }
  function streak(s, api) {
    var k = L.streakOf(s), box = $('pw-streak'), ice = '', days = '', say;
    for (var i = 0; i < k.max; i++) ice += '<span class="pw-ice' + (i < k.frz ? ' on' : '') + '"></span>';
    k.days.forEach(function (x) { days += '<li class="' + (x.on ? 'on' : x.ice ? 'ice' : '') + (x.now ? ' now' : '') + '"><i></i>' + dayName(x.d) + '</li>'; });
    if (k.state === 'today') say = 'Won today. Day ' + (k.n + k.next) + ' pays <b>+' + k.pay + '</b> (' + U.plural(k.next, 'day', 'days') + ' to go).';
    else if (k.state === 'keep') say = 'Win any game today to make it ' + (k.n + 1) + '.' + (k.next === 1 ? ' That day pays <b>+' + k.pay + '</b>.' : '');
    else if (k.state === 'ice') say = 'You missed ' + U.plural(k.missed, 'day', 'days') + '. Win today: ' + (k.missed === 1 ? 'a freeze saves it' : k.missed + ' freezes save them') + '.';
    else if (k.state === 'lost') say = 'The streak ended. Win any game today to start again.' + (k.frz ? ' Your freezes stay.' : '');
    else say = 'Win any game to start a streak. Every 7th day in a row: <b>+' + k.pay + '</b>.';
    box.innerHTML = '<div class="pw-head"><h2 id="pw-sh">Day streak</h2><span class="pw-left">Best ' + k.best + '</span></div>' +
      '<div class="pw-top"><div class="pw-sn">' + FLAME + '<p><b>' + k.n + '</b><span>' + (k.n === 1 ? 'day' : 'days in a row') + '</span></p></div>' +
      '<div class="pw-frz" role="group" aria-label="Freezes: ' + k.frz + ' of ' + k.max + '">' + ice + '<button type="button" class="pw-frz-buy" id="pw-frz">Freeze ' + U.ART.penny + k.price + '</button></div></div>' +
      '<ol class="pw-days" aria-label="The last 7 days">' + days + '</ol><p class="pw-say">' + say + ' A freeze saves a missed day.</p>';
    var b = $('pw-frz');
    b.disabled = !s.on || k.frz >= k.max || s.coins < k.price;
    b.setAttribute('aria-label', 'Buy a streak freeze for ' + k.price + ' Pennies' + (k.frz >= k.max ? ' (you hold ' + k.max + ')' : ''));
    b.addEventListener('click', function () {
      var x = L.buyFreeze(st);
      api.say(x.ok ? 'Freeze bought. It saves your streak for one missed day.' : x.why === 'full' ? 'You hold ' + k.max + ' freezes already.' : x.why === 'coins' ? 'Not enough Pennies.' : 'Could not buy it.');
      api.draw(); if ($('pw-frz') && !$('pw-frz').disabled) $('pw-frz').focus();
    });
  }
  // The 4th shop tile: Pip hints for the number grids, D.HINT_BUY a day of their own.
  function hintTile(s, api) {
    var box = $('pp-tiles'), t = s.day === L.today() ? s.t.hbuy : 0, b = doc.createElement('button');
    box.classList.add('four');
    b.type = 'button'; b.className = 'pp-tile'; b.id = 'pw-hint';
    b.disabled = !s.on || t >= D.HINT_BUY || s.hint >= D.HINT_MAX || s.coins < D.HINT;
    b.innerHTML = '<span class="rw-ic">' + BULB + '</span><b>Pip hint</b><span class="pp-price">' + U.ART.penny + D.HINT + '</span>';
    b.setAttribute('aria-label', 'Buy a Pip hint for Sudoku, CalcuDoku, Futoshiki and Skyscrapers, ' + D.HINT + ' Pennies. You have ' + s.hint + '.');
    b.addEventListener('click', function () {
      var x = L.buyHint(st);
      api.say(x.ok ? 'Pip hint bought. You have ' + x.s.hint + '. Use them in Sudoku, CalcuDoku, Futoshiki and Skyscrapers.' :
        x.why === 'cap' ? D.HINT_BUY + ' hints a day. More tomorrow.' : x.why === 'full' ? 'You hold ' + D.HINT_MAX + ' already.' : x.why === 'coins' ? 'Not enough Pennies.' : 'Could not buy it.');
      api.draw(); if ($('pw-hint') && !$('pw-hint').disabled) $('pw-hint').focus();
    });
    box.appendChild(b);
    $('pw-hints').textContent = s.hint ? 'Pip hints: you have ' + s.hint + '. ' + (D.HINT_BUY - t) + ' of ' + D.HINT_BUY + ' left to buy today.' : '';
  }
  root.OGPassportWeek = {
    draw: function (s, api) { tour(s, api); streak(s, api); hintTile(s, api); },
    done: function () { fresh = {}; }   // the tick pop plays once
  };
})(typeof window !== 'undefined' ? window : globalThis);
