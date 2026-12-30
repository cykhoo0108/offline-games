// First-visit welcome (v1.252.0, index.html only): one question, then 4 games, then Home. The rules are in
// js/menu/welcome.js, the profiles and lists in js/menu/explore-data.js, the dot burst in js/menu/welcome-fx.js.
// Loads BEFORE js/menu/draw.js: it reads the storage keys while it loads, before Home writes My games, so a new
// player is told from an old one. Home is redrawn after with a hashchange event (draw.js listens), so draw.js is
// not changed. Configuration gets a "Show the welcome again" row. Nothing leaves the phone: one key, og.welcome.v1.
(function (root) {
  'use strict';
  var priv = root.MenuParts, W = root.Welcome, E = root.Explore;
  if (!priv || !W || !E || !root.document) return;
  var doc = root.document, get = priv.get, put = priv.put, byId = priv.byId;
  var keys = [];
  try { var s = root.localStorage; for (var i = 0; s && i < s.length; i++) keys.push(s.key(i)); } catch (e) { keys = ['?']; }
  var PLUS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  var PLAY = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
  var TICK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var K = '#1e1b1b', SW = ' stroke="' + K + '" stroke-width="2.2" stroke-linejoin="round"';
  // Pip waving (the Outlined Cartoon Pip of js/town-art.js, v1.286.0): cream body in an ink line, big white eyes with
  // thick brows, an open smile, pink cheeks, a hand that waves (.wl-hand, CSS).
  var PIP = '<svg class="wl-pip" viewBox="0 0 72 64" aria-hidden="true">' +
    '<ellipse cx="27" cy="56" rx="7" ry="4" fill="#e8a65a"' + SW + '/><ellipse cx="45" cy="56" rx="7" ry="4" fill="#e8a65a"' + SW + '/>' +
    '<g class="wl-hand"><ellipse cx="60" cy="22" rx="5" ry="6" fill="#fbf1d6"' + SW + '/><path d="M58.6 17.2v3M61.4 17.2v3" stroke="' + K + '" stroke-width="1" stroke-linecap="round"/></g>' +
    '<circle cx="36" cy="32" r="22" fill="#fbf1d6"' + SW + '/><path d="M17.4 30q0-5 2.6-8.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' +
    '<ellipse cx="28.5" cy="27.5" rx="4.3" ry="5" fill="#fff" stroke="' + K + '" stroke-width="1.3"/><ellipse cx="43.5" cy="27.5" rx="4.3" ry="5" fill="#fff" stroke="' + K + '" stroke-width="1.3"/>' +
    '<circle cx="29.5" cy="28.4" r="2.5" fill="' + K + '"/><circle cx="44.5" cy="28.4" r="2.5" fill="' + K + '"/><circle cx="30.4" cy="27.3" r=".9" fill="#fff"/><circle cx="45.4" cy="27.3" r=".9" fill="#fff"/>' +
    '<path d="M24.4 19.6Q28.5 17 32.4 19.2" fill="none" stroke="' + K + '" stroke-width="2.2" stroke-linecap="round"/><path d="M39.6 19.2Q43.5 17 47.6 19.6" fill="none" stroke="' + K + '" stroke-width="2.2" stroke-linecap="round"/>' +
    '<ellipse cx="21.5" cy="36" rx="3.2" ry="1.9" fill="#f6a3b6"/><ellipse cx="50.5" cy="36" rx="3.2" ry="1.9" fill="#f6a3b6"/>' +
    '<path d="M31.5 35.4Q36 36.6 40.5 35.4Q40 41 36 41Q32 41 31.5 35.4z" fill="#8a1b1b" stroke="' + K + '" stroke-width="1.4" stroke-linejoin="round"/><path d="M33.6 39.4Q36 38 38.4 39.4Q37.4 40.6 36 40.6Q34.6 40.6 33.6 39.4z" fill="#ec7d78"/></svg>';
  var dlg = null, profile = null;

  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(cls, text, html) {
    var b = el('button', cls);
    b.type = 'button';
    if (html) b.insertAdjacentHTML('beforeend', html);
    if (text) b.appendChild(el('span', null, text));
    return b;
  }
  function motion() { var F = root.FX; return !!(F && F.on && F.on() && !(F.reduced && F.reduced())); }

  function build() {
    dlg = el('dialog', 'wl');
    dlg.id = 'wl';
    dlg.setAttribute('aria-labelledby', 'wl-h');
    // Step 1: the question.
    var s1 = el('div', 'wl-step');
    s1.id = 'wl-1';
    var top = el('div', 'wl-top');
    top.insertAdjacentHTML('beforeend', PIP);
    var skip = btn('btn wl-skip', 'Skip');
    skip.id = 'wl-skip';
    skip.addEventListener('click', function () { finish(); });
    top.appendChild(skip);
    s1.appendChild(top);
    var h = el('h2', 'wl-h', 'Hi! What do you like?');
    h.id = 'wl-h';
    h.tabIndex = -1;
    s1.appendChild(h);
    s1.appendChild(el('p', 'wl-sub', 'Pick one. We’ll find you 4 games.'));
    var grid = el('ul', 'wl-grid');
    grid.setAttribute('aria-labelledby', 'wl-h');
    W.PROFILES.forEach(function (p, i) {
      var li = el('li'), b = el('button', 'wl-p');
      b.type = 'button';
      b.style.setProperty('--i', i);
      b.setAttribute('data-profile', p.id);
      b.insertAdjacentHTML('beforeend', p.icon);
      var t = el('span', 'wl-pt');
      t.appendChild(el('b', null, p.name));
      t.appendChild(el('small', null, p.blurb));
      b.appendChild(t);
      b.addEventListener('click', function () { pick(p, b); });
      li.appendChild(b);
      grid.appendChild(li);
    });
    s1.appendChild(grid);
    // Step 2: the 4 games.
    var s2 = el('div', 'wl-step');
    s2.id = 'wl-2';
    s2.hidden = true;
    var top2 = el('div', 'wl-top');
    var back = btn('btn wl-back', 'Back', '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>');
    back.id = 'wl-back';
    back.setAttribute('aria-label', 'Back: pick again');
    back.addEventListener('click', function () { step(1); });
    top2.appendChild(back);
    s2.appendChild(top2);
    var h2 = el('h2', 'wl-h');
    h2.id = 'wl-h2';
    h2.tabIndex = -1;
    s2.appendChild(h2);
    s2.appendChild(el('p', 'wl-sub', 'Add the ones you like to Home, or play one now.'));
    var list = el('ul', 'wl-list');
    list.id = 'wl-list';
    s2.appendChild(list);
    var say = el('p', 'wl-say');
    say.id = 'wl-say';
    say.setAttribute('role', 'status');
    say.setAttribute('aria-live', 'polite');
    s2.appendChild(say);
    var foot = el('div', 'wl-foot');
    var home = btn('btn primary wl-home', 'Go to Home');
    home.id = 'wl-home';
    home.addEventListener('click', function () { finish(); });
    foot.appendChild(home);
    s2.appendChild(foot);
    var cv = el('canvas', 'wl-fx');
    cv.setAttribute('aria-hidden', 'true');
    [s1, s2, cv].forEach(function (n) { dlg.appendChild(n); });
    // Esc is Skip.
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); finish(); });
    doc.body.appendChild(dlg);
  }

  function step(n) {
    var a = doc.getElementById('wl-1'), b = doc.getElementById('wl-2');
    a.hidden = n !== 1;
    b.hidden = n !== 2;
    dlg.scrollTop = 0;
    if (n === 1) {
      var on = profile && dlg.querySelector('[data-profile="' + profile.id + '"]');
      (on || doc.getElementById('wl-h')).focus();
    } else doc.getElementById('wl-h2').focus();
  }

  function pick(p, b) {
    profile = p;
    put(E.KEY, { profile: p.id });
    drawPicks();
    var go = function () { step(2); };
    if (!motion()) return go();
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    var r = b.getBoundingClientRect();
    if (root.WelcomeFx) root.WelcomeFx.burst(dlg.querySelector('.wl-fx'), r.left + r.width / 2, r.top + r.height / 2);
    root.setTimeout(go, 180);
  }

  function drawPicks() {
    var list = doc.getElementById('wl-list'), say = doc.getElementById('wl-say');
    list.textContent = '';
    say.textContent = '';
    var shown = W.picks(profile.id, priv.mine().concat(priv.moreMine()), function (id) { return !!byId(id); });
    doc.getElementById('wl-h2').textContent = (shown.length === 1 ? '1 game' : shown.length + ' games') + ' for a ' + profile.name;
    if (!shown.length) list.appendChild(el('li', 'wl-none', 'You have them all on Home already!'));
    shown.forEach(function (x, i) {
      var g = byId(x.id), li = el('li', 'wl-row');
      li.style.setProperty('--i', i);
      li.setAttribute('data-game', g.id);
      li.insertAdjacentHTML('beforeend', g.icon);
      var t = el('div', 'wl-rt');
      t.appendChild(el('h3', null, g.name));
      t.appendChild(el('p', null, x.why));
      li.appendChild(t);
      var acts = el('div', 'wl-acts');
      var add = btn('btn wl-add', 'Home', PLUS);
      add.setAttribute('aria-label', 'Add ' + g.name + ' to Home');
      add.addEventListener('click', function () {
        if (add.getAttribute('aria-disabled') === 'true') return;
        priv.addGame(g.id);
        add.textContent = '';
        add.insertAdjacentHTML('beforeend', TICK);
        add.appendChild(el('span', null, 'On Home'));
        add.setAttribute('aria-disabled', 'true');
        add.setAttribute('aria-label', g.name + ' is on Home');
        add.classList.add('on');
        if (motion()) { add.classList.remove('pop'); void add.offsetWidth; add.classList.add('pop'); }
        say.textContent = 'Added ' + g.name + ' to Home.';
      });
      var play = el('a', 'btn primary wl-play');
      play.href = g.url;
      play.setAttribute('aria-label', 'Play ' + g.name);
      play.insertAdjacentHTML('beforeend', PLAY);
      play.appendChild(el('span', null, 'Play'));
      play.addEventListener('click', function () { priv.markSeen(g.id); put(W.KEY, { state: 'done' }); });
      acts.appendChild(add);
      acts.appendChild(play);
      li.appendChild(acts);
      list.appendChild(li);
    });
  }

  function open() {
    if (!dlg) build();
    profile = null;
    put(W.KEY, { state: 'open' });
    dlg.classList.toggle('wl-go', motion());
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    doc.documentElement.classList.add('wl-on');
    step(1);
  }

  function finish() {
    put(W.KEY, { state: 'done' });
    if (dlg && dlg.open) dlg.close();
    else if (dlg) dlg.removeAttribute('open');
    doc.documentElement.classList.remove('wl-on');
    // Home redraws on hashchange (js/menu/draw.js showView): the games just added show up.
    try { root.dispatchEvent(new root.HashChangeEvent('hashchange')); } catch (e) { /* old browser: shown on next visit */ }
    root.scrollTo(0, 0);
    var hb = doc.getElementById('home-btn');
    if (hb) hb.focus();
  }

  // Configuration: "Show the welcome again".
  function wireCfg() {
    var cfg = doc.getElementById('cfg-sheet');
    if (!cfg || doc.getElementById('wl-again')) return;
    var l = el('p', 'cfg-l', 'Welcome');
    l.id = 'cfg-wl';
    var row = el('div', 'cfg-row');
    var b = btn('btn', 'Show the welcome again');
    b.id = 'wl-again';
    b.addEventListener('click', function () {
      if (cfg.open) cfg.close();
      if (!W.onHome(root.location.hash)) {
        try { root.history.pushState(null, '', root.location.pathname + root.location.search); } catch (e) { /* stays */ }
        try { root.dispatchEvent(new root.HashChangeEvent('hashchange')); } catch (e) { /* stays */ }
      }
      open();
    });
    row.appendChild(b);
    cfg.appendChild(l);
    cfg.appendChild(row);
  }

  function start() {
    wireCfg();
    var saved = get(W.KEY);
    // shortcut: browser tests (navigator.webdriver) see plain Home unless they set og.welcome.v1 open, so the
    // other suites' first visits are not covered by the card. tests/e2e-welcome.js clears webdriver to test it.
    if (root.navigator && root.navigator.webdriver && W.state(saved) !== 'open') return;
    if (!W.fresh(keys, saved)) return;
    if (W.onHome(root.location.hash)) open();
    else if (!W.state(saved)) put(W.KEY, { state: 'wait' });   // Home writes My games now; still new next visit
  }
  if (doc.readyState !== 'complete') doc.addEventListener('DOMContentLoaded', start);
  else start();
  priv.welcome = { open: open, finish: finish };
})(typeof window !== 'undefined' ? window : globalThis);
