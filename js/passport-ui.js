// The Pip Passport page (v1.223.0, offline-apps-design/linked-games): Rewards at the top when items wait (the way back
// after the Home card's x), the Penny balance and today's cap, a tab and a stamp page for each Home group, Maths today,
// the shop, the log and the switch line. Rules: js/link.js; shared parts: js/link-ui.js; styles: css/passport.css.
// A stamp that came since the last visit thumps in (a small press and an ink ring); reduced motion or Effects off: shown.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, doc = root.document;
  if (!L || !U || !doc.getElementById('pp')) return;
  var $ = function (id) { return doc.getElementById(id); };
  var D = L.DATA, VISIT = 'og.link.pv', DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var st = U.store(), cur = 'maths', fresh = {};
  $('pp-coin').innerHTML = U.ART.penny;
  $('rw').querySelector('.rw-gift').innerHTML = U.ART.gift;

  function getVisit() { try { return +st.getItem(VISIT) || 0; } catch (e) { return 0; } }
  function setVisit(n) { try { st.setItem(VISIT, String(n)); } catch (e) { /* private mode */ } }
  function say(t) { $('pp-say').textContent = t; }
  function dayName(d) { var p = d.split('-'); return DAYS[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; }

  // Stamps that came since the last visit thump in, and their page opens first.
  (function () {
    var s = L.read(st), seen = getVisit(), last = null;
    s.log.forEach(function (e) { if (e.k === 'stamp' && e.s > seen) { fresh[e.g] = 1; last = e.g; } });
    if (last && L.BY_ID[last]) cur = L.BY_ID[last].page;
    setVisit(s.seq);
  })();

  function rewards() {
    var s = L.read(st), n = L.waiting(s);
    $('rw').hidden = !n;
    if (n) { U.list($('rw-list'), { say: say, onChange: draw }); $('rw-n').textContent = String(n); }
  }
  function tabs(s) {
    var box = $('pp-tabs');
    box.textContent = '';
    D.PAGES.forEach(function (p) {
      var ids = L.PAGE_OF[p.id], got = ids.filter(function (id) { return s.stamps[id]; }).length, b = doc.createElement('button');
      b.type = 'button'; b.className = 'pp-tab' + (s.pages[p.id] ? ' full' : ''); b.setAttribute('role', 'tab'); b.id = 'pp-t-' + p.id;
      b.setAttribute('aria-selected', String(p.id === cur)); b.tabIndex = p.id === cur ? 0 : -1;
      b.setAttribute('aria-controls', 'pp-page');
      b.innerHTML = U.esc(p.name) + ' <span>' + got + '/' + ids.length + '</span>';
      b.addEventListener('click', function () { cur = p.id; draw(); $('pp-t-' + p.id).focus(); });
      box.appendChild(b);
    });
    var on = box.querySelector('[aria-selected="true"]');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  $('pp-tabs').addEventListener('keydown', function (e) {
    var i = D.PAGES.map(function (p) { return p.id; }).indexOf(cur), n = D.PAGES.length;
    if (e.key === 'ArrowRight') i = (i + 1) % n; else if (e.key === 'ArrowLeft') i = (i + n - 1) % n; else if (e.key === 'Home') i = 0; else if (e.key === 'End') i = n - 1; else return;
    e.preventDefault(); cur = D.PAGES[i].id; draw(); $('pp-t-' + cur).focus();
  });
  function page(s) {
    var p = D.PAGES.filter(function (x) { return x.id === cur; })[0], ids = L.PAGE_OF[cur], ul = $('pp-stamps'), today = L.today();
    var got = ids.filter(function (id) { return s.stamps[id]; }).length, full = !!s.pages[cur];
    $('pp-ph').textContent = p.name; $('pp-of').textContent = got + ' of ' + ids.length + ' stamps';
    $('pp-page').setAttribute('aria-labelledby', 'pp-t-' + cur);
    $('pp-page').classList.toggle('full', full);
    ul.textContent = '';
    ids.forEach(function (id, k) {
      var g = L.BY_ID[id], li = doc.createElement('li'), has = s.stamps[id], sticks = (s.dsticks[id] || []).slice(-2);
      li.className = 'pp-st' + (has ? '' : ' empty') + (has && fresh[id] && !U.calm() ? ' thump' : '');
      var art = has ? U.stamp(g, k, full) : '<span class="pp-slot" aria-hidden="true">' + U.esc(g.glyph) + '</span>';
      var tags = sticks.map(function (d) { return '<i class="' + (d === today ? 'now' : '') + '">' + dayName(d) + '</i>'; }).join('');
      li.innerHTML = '<span class="pp-art">' + art + '</span><b>' + U.esc(g.name) + '</b>' + (tags ? '<span class="pp-tags">' + tags + '</span>' : '');
      li.setAttribute('aria-label', g.name + (has ? ', stamped' + (sticks.length ? ', daily ' + sticks.map(dayName).join(' and ') : '') : ', not stamped yet'));
      ul.appendChild(li);
    });
    var left = ids.length - got;
    $('pp-note').innerHTML = U.ART.penny + '<span>' + (full ? 'Page full: +' + D.PAY.page + ' Pennies and a gold edge.' : left + (left === 1 ? ' more stamp fills' : ' more stamps fill') + ' this page: <b>+' + D.PAY.page + '</b> and a gold edge.') + '</span>';
  }
  function maths(s) {
    var t = L.todayOf(s), dots = '';
    for (var i = 0; i < D.SPOOL_AT; i++) dots += '<i class="' + (i < t.maths ? 'on' : '') + '"></i>';
    $('pp-mt').innerHTML =
      '<li><span class="rw-ic">' + U.ART.snap + '</span><span class="rw-t"><b>First Maths daily</b><span>1 Snap for Pip Swap</span></span><span class="pp-st8">' + (t.snap ? '\u2713 Sent' : 'Not yet') + '</span></li>' +
      '<li><span class="rw-ic">' + U.ART.spool + '</span><span class="rw-t"><b>3 different Maths dailies</b><span>1 Spool for Pip Swap</span></span><span class="pp-dots" aria-label="' + Math.min(t.maths, D.SPOOL_AT) + ' of ' + D.SPOOL_AT + '">' + (t.spool ? '\u2713 Sent' : dots) + '</span></li>';
  }
  // v1.226.0 Linked unlocks (D.OPENS): each pact or box, open (Go to the game it is for) or its task (Go to the game that opens it).
  var GO_NAME = { dice: 'Pip Climb', bugpath: 'Bug Path' };
  function links(s) {
    var ul = $('pp-links'), rails = s.rails || {};
    ul.textContent = '';
    L.opensOf(s).forEach(function (o) {
      var li = doc.createElement('li'), on = !!o.day, prog = '';
      if (!on && o.u === 'spite') prog = ' (' + s.prog.carpark.length + ' of ' + D.CARPARK_N + ')';
      if (!on && (o.u === 'spark' || o.u === 'sparekey')) { var w = o.u === 'spark' ? 'shores' : 'wilds', need = o.u === 'spark' ? 2 : 4; prog = ' (' + Math.min(need, (rails[w] || []).length) + ' of ' + need + ')'; }
      li.className = 'pp-ln' + (on ? ' on' : '');
      li.innerHTML = '<span class="rw-ic">' + (on ? U.ART.open : U.ART.lock) + '</span><span class="rw-t"><b>' + U.esc(o.name) + '</b><span>' +
        U.esc(o.what + (o.game === 'dice' ? ' in Pip Climb' : '') + '. ' + (on ? 'Open since ' + dayName(o.day) + ' ' + o.day.slice(5) + '.' : o.task + prog + '.')) + '</span></span>' +
        '<a class="btn' + (on ? ' primary' : '') + '" href="../games/' + (on ? o.game : o.go) + '/">' + (on ? U.esc(GO_NAME[o.game]) : 'Go') + '</a>';
      li.setAttribute('aria-label', o.name + ', ' + o.what + ', ' + (on ? 'open' : 'locked: ' + o.task + prog));
      ul.appendChild(li);
    });
    var lk = D.LOOKS.filter(function (x) { return s.looks[x.id]; });
    $('pp-looks').innerHTML = lk.length ? lk.map(function (x) { return '<span class="pp-chip">' + U.esc(x.name) + (x.soon ? ' <small>(soon)</small>' : '') + '</span>'; }).join('') : 'None yet. Pip Rails solo quests give stickers and frames.';
    var n = 0; Object.keys(rails).forEach(function (w) { n += rails[w].length; });
    $('pp-rails').textContent = 'Pip Rails solo quests: ' + n + ' of ' + D.RAILS_ALL.n + '. Prizes at 2, 4 and 8 quests in a world.';
  }
  function shop(s) {
    var t = L.todayOf(s), box = $('pp-tiles');
    $('pp-left').textContent = t.buys + ' of ' + D.BUY_CAP + ' left today';
    box.textContent = '';
    D.SHOP.forEach(function (it) {
      var b = doc.createElement('button');
      b.type = 'button'; b.className = 'pp-tile';
      b.disabled = !s.on || !t.buys || s.coins < it.price;
      b.innerHTML = '<span class="rw-ic">' + U.ART[it.id] + '</span><b>' + U.esc(it.name) + '</b><span class="pp-price">' + U.ART.penny + it.price + '</span>';
      b.setAttribute('aria-label', 'Buy ' + it.name + ' for Pip Swap, ' + it.price + ' Pennies');
      b.addEventListener('click', function () {
        var r = L.buy(st, it.id);
        say(r.ok ? it.name + ' bought. It is in Pip Swap\u2019s bag when you open it.' : r.why === 'cap' ? '3 buys a day. More tomorrow.' : r.why === 'coins' ? 'Not enough Pennies.' : 'Could not buy it. Try again.');
        draw();
      });
      box.appendChild(b);
    });
  }
  function wearName(g) { var hit = ''; Object.keys(L.WEAR || {}).forEach(function (id) { if (id.split('.')[2] === g) hit = L.WEAR[id].name; }); return hit; }
  function logList(s) {
    var ul = $('pp-log'), rows = s.log.slice(-30).reverse();
    ul.textContent = '';
    rows.forEach(function (e) {
      var li = doc.createElement('li'), g = L.BY_ID[e.g], name = g ? g.name : '', txt;
      if (e.k === 'coin') txt = '+' + e.n + ' \u00b7 ' + name;
      else if (e.k === 'stamp') txt = 'Stamp \u00b7 ' + name + ' +' + e.n;
      else if (e.k === 'page') txt = 'Page full \u00b7 ' + (U.PAGE_NAME[e.g] || '') + ' +' + e.n;
      else if (e.k === 'snap' || e.k === 'spool') txt = '1 ' + L.ITEM[e.k].name + ' for Pip Swap';
      else if (e.k === 'claim') txt = 'Claimed ' + e.n + ' ' + (L.ITEM[e.g] ? L.ITEM[e.g].name : '');
      else if (e.k === 'open') txt = 'Open \u00b7 ' + (L.OPEN[e.g] ? L.OPEN[e.g].name : '');
      else if (e.k === 'look') txt = 'Keepsake \u00b7 ' + (L.LOOK[e.g] ? L.LOOK[e.g].name : '');
      else if (e.k === 'mark') txt = '+' + e.n + ' \u00b7 ' + U.words({ kind: 'mark', g: e.g, n: e.n, why: (e.w || []).join(',') }).sub.replace(/\.$/, '');
      else if (e.k === 'buy') txt = 'Bought ' + (e.g === 'moves3' ? '+3 Moves' : L.ITEM[e.g] ? L.ITEM[e.g].name : '') + ' ' + e.n;
      // v1.227.0 Phase 3: the Tour, the streak, freezes and Pip hints (js/link-week.js).
      else if (e.k === 'tour') txt = 'Tour \u00b7 ' + (L.TASK && L.TASK[e.g] ? L.TASK[e.g].text : '') + ' +' + e.n;
      else if (e.k === 'tourall') txt = 'Tour \u00b7 all 5 done +' + e.n;
      else if (e.k === 'reroll') txt = 'Tour swap \u00b7 ' + (L.TASK && L.TASK[e.g] ? L.TASK[e.g].text : '') + ' ' + e.n;
      else if (e.k === 'streak') txt = 'Day streak \u00b7 ' + ((e.w || [])[0] || '').slice(1) + ' days +' + e.n;
      else if (e.k === 'freeze') txt = 'Bought a streak freeze ' + e.n;
      else if (e.k === 'hint') txt = 'Bought a Pip hint ' + e.n;
      else if (e.k === 'usehint') txt = 'Pip hint used \u00b7 ' + name;
      else if (e.k === 'build') txt = 'Pip Town \u00b7 ' + name + ' ' + e.n;   // v1.228.0 Phase 4
      else if (e.k === 'wear' || e.k === 'wbuy') txt = (e.k === 'wear' ? 'New look \u00b7 ' : 'Bought a look \u00b7 ') + wearName(e.g) + (e.n ? ' ' + e.n : '');
      else if (e.k === 'lbuy') txt = 'Missed daily ticket \u00b7 ' + name + ' ' + e.n;
      else if (e.k === 'late') txt = 'Missed daily won \u00b7 ' + name;
      else return;
      li.innerHTML = '<time>' + dayName(e.d) + ' ' + e.d.slice(5) + '</time> ' + U.esc(txt);
      ul.appendChild(li);
    });
    if (!rows.length) ul.innerHTML = '<li>Nothing yet. Win a game to get your first stamp.</li>';
  }
  function draw() {
    var s = L.read(st), t = L.todayOf(s);
    rewards();
    $('pp-off').hidden = s.on === 1;
    $('pp-coins').textContent = String(s.coins);
    $('pp-today').textContent = t.coins + ' of ' + t.cap;
    $('pp-todaybar').style.width = Math.round(100 * t.coins / t.cap) + '%';
    tabs(s); page(s); maths(s); links(s); shop(s);
    if (root.OGPassportWeek) root.OGPassportWeek.draw(s, API);   // v1.227.0 Tour, streak, Pip hint tile
    if (root.OGPassportLate) root.OGPassportLate.draw(s, API);   // v1.228.0 Missed dailies
    logList(s);
    $('pp-foot').innerHTML = 'Linked games is ' + (s.on ? 'on' : 'off') + '. <a href="../#config">Change in Configuration</a>.';
  }
  var API = { draw: draw, say: say };
  draw();
  fresh = {};   // the thump plays once
  if (root.OGPassportWeek) root.OGPassportWeek.done();
  root.addEventListener('pageshow', function (e) { if (e.persisted) draw(); });
})(typeof window !== 'undefined' ? window : globalThis);
