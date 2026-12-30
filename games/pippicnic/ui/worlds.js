// Pip Picnic Worlds screen (v3): 4 World cards (stars n/18, levels n/6, a lock until it opens), then a World's 6
// level buttons. DOM only; the rules for what is open live in logic/progress.js. Opens from the Worlds button;
// a tap on an open level calls PicnicUI.start(id). When a win opens a World, the next time the cards show, that
// card's lock pops (reduced motion: no pop).
(function () {
  'use strict';
  var R = window.PicnicProgress, LEVELS = window.PicnicLevels;
  var $ = function (id) { return document.getElementById(id); };
  var box = $('worlds'), list = $('wd-list'), title = $('wd-title'), back = $('wd-back');
  var pending = 0, showing = 0;   // pending: a World that just opened; showing: the World whose levels show (0: cards)
  var DECO = {
    1: '<circle cx="10" cy="30" r="4" fill="#f28cb4"/><circle cx="10" cy="30" r="1.6" fill="#f7cc2a"/><circle cx="24" cy="34" r="3" fill="#fffdf8"/><circle cx="24" cy="34" r="1.2" fill="#f7cc2a"/><path d="M36 38q2-8 5-10M40 38q-1-6 3-9" stroke="#2f6a36" stroke-width="1.6" fill="none"/>',
    2: '<path d="M2 32q6-5 12 0t12 0 12 0" stroke="#3f74c9" stroke-width="2" fill="none"/><path d="M2 38q6-5 12 0t12 0 12 0" stroke="#9fd6ee" stroke-width="2" fill="none"/><path d="M34 14a6 6 0 0 1 10 2l-5 7z" fill="#f28cb4"/>',
    3: '<path d="M8 38 14 20l6 18z" fill="#2f6a36"/><path d="M20 38l6-14 6 14z" fill="#6bbf45"/><path d="M36 30a5 4 0 0 1 10 0z" fill="#d8413a"/><rect x="40" y="30" width="2.4" height="6" fill="#f8ecd0"/>',
    4: '<path d="M38 8a8 8 0 1 0 6 13 6.5 6.5 0 1 1-6-13z" fill="#f7cc2a"/><circle cx="10" cy="10" r="1.4" fill="#9157c2"/><circle cx="22" cy="6" r="1" fill="#9157c2"/><circle cx="28" cy="16" r="1.2" fill="#9157c2"/><rect x="8" y="26" width="8" height="10" rx="2" fill="#ef8a26"/><path d="M10 26v-3h4v3" stroke="#2e2a33" stroke-width="1.4" fill="none"/>'
  };
  function stars(n) { return '\u2605\u2605\u2605'.slice(0, n) + '\u2606\u2606\u2606'.slice(0, 3 - n); }
  function calm() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function cards() {
    var sv = PicnicUI.save(), cur = PicnicUI.level();
    showing = 0; title.textContent = 'Worlds'; back.hidden = true; list.className = 'wd-cards';
    list.innerHTML = '';
    R.WORLDS.forEach(function (W) {
      var open = R.worldOpen(sv, LEVELS, W.id), lvs = R.levelsOf(LEVELS, W.id), b = document.createElement('button');
      var done = R.clearedIn(sv, LEVELS, W.id), st = R.starsIn(sv, LEVELS, W.id);
      b.type = 'button'; b.className = 'wd-card w' + W.id + (open ? '' : ' locked') + (cur && cur.world === W.id ? ' here' : '') + (pending === W.id && !calm() ? ' popping' : '');
      b.dataset.world = W.id;
      b.innerHTML = '<svg class="wd-deco" viewBox="0 0 48 42" aria-hidden="true">' + DECO[W.id] + '</svg>' +
        '<span class="wd-n">World ' + W.id + '</span><span class="wd-name">' + W.name + '</span><span class="wd-blurb">' + W.blurb + '</span>' +
        (open ? '<span class="wd-meta"><span>\u2605 ' + st + '/' + lvs.length * 3 + '</span><span>' + done + '/' + lvs.length + ' levels</span></span>' :
          '<span class="wd-meta lock"><svg viewBox="0 0 16 18" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2" stroke="currentColor" stroke-width="2.2" fill="none"/><rect x="1.5" y="7" width="13" height="10.5" rx="2.5" fill="currentColor"/></svg>Clear ' + R.NEED + ' levels of ' + R.WORLDS[W.id - 2].name + '</span>');
      b.setAttribute('aria-label', 'World ' + W.id + ', ' + W.name + (open ? ', ' + st + ' of ' + lvs.length * 3 + ' stars, ' + done + ' of ' + lvs.length + ' levels cleared' : ', locked: clear ' + R.NEED + ' levels of ' + R.WORLDS[W.id - 2].name));
      if (!open) b.setAttribute('aria-disabled', 'true');
      b.addEventListener('click', function () { if (open) levels(W.id); else { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } });
      list.appendChild(b);
    });
    pending = 0;
  }
  function levels(w) {
    var sv = PicnicUI.save(), W = R.WORLDS[w - 1], cur = PicnicUI.level();
    showing = w; title.textContent = 'World ' + w + ': ' + W.name; back.hidden = false; list.className = 'wd-levels w' + w;
    list.innerHTML = '';
    R.levelsOf(LEVELS, w).forEach(function (L, k) {
      var open = R.levelOpen(sv, LEVELS, L.id), n = sv.stars[L.id] || 0, b = document.createElement('button');
      b.type = 'button'; b.className = 'wd-lv' + (sv.done[L.id] ? ' done' : '') + (open && !sv.done[L.id] ? ' next' : '') + (cur && cur.id === L.id ? ' here' : '');
      b.disabled = !open; b.dataset.level = L.id;
      b.innerHTML = '<b>' + (k + 1) + '</b><span class="wd-lname">' + L.name + '</span><span class="wd-st">' + (sv.done[L.id] ? stars(n) : open ? 'new' : 'locked') + '</span>';
      b.setAttribute('aria-label', 'Level ' + (k + 1) + ', ' + L.name + (sv.done[L.id] ? ', ' + n + ' stars' : open ? '' : ', locked'));
      b.addEventListener('click', function () { hide(); PicnicUI.start(L.id); });
      list.appendChild(b);
    });
  }
  function show() {
    box.hidden = false; document.body.classList.add('on-map');
    var L = PicnicUI.level();
    if (pending) cards(); else levels(L ? L.world : 1);
    var f = list.querySelector('.here, .next') || list.querySelector('button:not([disabled])');
    if (f) f.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function hide() { box.hidden = true; document.body.classList.remove('on-map'); PicnicUI.resize(); }

  $('b-worlds').addEventListener('click', show);
  back.addEventListener('click', cards);
  $('wd-close').addEventListener('click', hide);
  document.addEventListener('keydown', function (e) {
    if (box.hidden || e.key !== 'Escape') return;
    if (showing) cards(); else hide();
  });

  window.PicnicWorlds = { show: show, hide: hide, cards: cards, levels: levels, opened: function (w) { pending = w; } };
})();
