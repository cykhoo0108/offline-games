// RPG UI: the loot screen after a won fight, a chest or a job: fixed items (with gear icons), gold, EXP bars and
// level-ups (stat gains and techs learned). o: { title, note, loot: { items, gold }, exp, ups, then } where then is a
// screen name, { scr, arg } or a function. It plays in about 2.4 s: drops one by one, gold counts up, each EXP bar
// fills (a LEVEL UP pop with the gains when it crosses a level). A tap shows it all at once; so does reduced motion.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var LBL = { hp: 'HP', atk: 'ATK', def: 'DEF', aim: 'AIM', dodge: 'DODGE', will: 'WILL', en: 'EN' };
  var cur = null, timers = [], raf = 0, done = true;
  ui.loot = function (o) { cur = o; ui.save(); ui.show('loot'); };

  function clear() { timers.forEach(clearTimeout); timers = []; if (raf) root.cancelAnimationFrame(raf); raf = 0; }
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  // A count-up from a to b over ms, calling fn(value).
  function count(a, b, ms, fn) {
    var t0 = null;
    function step(t) {
      if (done) return;
      if (t0 == null) t0 = t;
      var k = Math.min(1, (t - t0) / ms);
      fn(Math.round(a + (b - a) * (1 - Math.pow(1 - k, 2))));
      if (k < 1 && !done) raf = root.requestAnimationFrame(step);
    }
    raf = root.requestAnimationFrame(step);
  }
  function gains(D, u) {
    var g = RPG.levelGains(D, u.hero, u.from, u.to);
    return RPG.keys(g).map(function (k) { return LBL[k] + ' +' + g[k]; }).join(' · ');
  }
  // Everything at its final value (the end of the play, a tap, or reduced motion).
  function finish(el, o) {
    if (done) return;
    done = true; clear();
    Array.prototype.forEach.call(el.querySelectorAll('.lt-it'), function (x) { x.classList.add('in'); });
    var g = el.querySelector('#lt-gold'); if (g) g.textContent = o.loot.gold + ' gold';
    Array.prototype.forEach.call(el.querySelectorAll('.lt-xp'), function (x) {
      var D = ui.D, S = ui.S, h = x.getAttribute('data-xp'), H = S.heroes[h], need = RPG.need(D, H.lv);
      x.querySelector('.lt-lv').textContent = 'Lv ' + H.lv;
      x.querySelector('.rp-bar i').style.width = Math.round(Math.min(100, H.exp * 100 / need)) + '%';
      x.querySelector('.lt-n').textContent = H.exp + ' / ' + need;
      var up = x.querySelector('.lt-up'); if (up) up.classList.add('in');
    });
    el.setAttribute('data-done', '1');
  }
  ui.screens.loot = { show: function () {
    var D = ui.D, S = ui.S, o = cur, el = doc.querySelector('[data-scr="loot"]'), cnt = {};
    clear(); done = false;
    (o.loot.items || []).forEach(function (i) { cnt[i] = (cnt[i] || 0) + 1; });
    var rows = RPG.keys(cnt).map(function (id) {
      return '<div class="rp-card rp-line lt-it">' + ui.icon(id) + '<div><b>' + ui.esc(ui.name(id)) + (cnt[id] > 1 ? ' x' + cnt[id] : '') + '</b><small>' + ui.esc(ui.itemText(id)) + '</small></div></div>';
    });
    if (o.loot.gold) rows.push('<div class="rp-card rp-line lt-it"><div><b id="lt-gold">0 gold</b></div></div>');
    var ups = {};
    (o.ups || []).forEach(function (u) { ups[u.hero] = u; });
    var heroes = o.exp != null ? S.party.filter(function (h) { return !RPG.isGuest(S, h); }) : [];
    var bars = heroes.map(function (h) {
      var u = ups[h], b0 = RPG.expBefore(D, S, h, o.exp);
      return '<div class="rp-card lt-xp" data-xp="' + h + '"><b>' + ui.esc(ui.name(h)) + ' · <span class="lt-lv">Lv ' + b0.lv + '</span></b>' +
        ui.bar(b0.exp, RPG.need(D, b0.lv), 'xp') + '<small>+' + o.exp + ' EXP · <span class="lt-n">' + b0.exp + ' / ' + RPG.need(D, b0.lv) + '</span></small>' +
        (u ? '<div class="lt-up"><span class="rp-tag up">Level up!</span><small>' + ui.esc(gains(D, u)) + (u.learned.length ? '<br>Learned ' + ui.esc(u.learned.map(ui.name).join(', ')) : '') + '</small></div>' : '') + '</div>';
    }).join('');
    el.innerHTML = ui.top(o.title || 'Loot', 'Fixed loot · the same every time', ui.gold()) +
      '<div class="lt-art">' + ui.art.place.chest().replace(/^/, '<svg viewBox="0 0 60 60" class="lt-chest" aria-hidden="true">' + root.RPGArt.defs()) + '</svg></div>' +
      '<div class="rp-pad">' + (o.note ? '<div class="rp-card rp-msg">' + ui.esc(o.note) + '</div>' : '') + (rows.join('') || '<p class="rp-note">Nothing here.</p>') + bars + '</div>' +
      '<div class="rp-row rp-foot"><button class="rp-btn" id="lt-gear" type="button">Gear</button><button class="rp-btn go" id="lt-ok" type="button">OK</button></div>';
    el.setAttribute('data-done', '0');
    ui.say('Got ' + (RPG.keys(cnt).map(ui.name).join(', ') || 'nothing') + (o.loot.gold ? ', ' + o.loot.gold + ' gold' : '') + (o.exp ? ', ' + o.exp + ' EXP' : '') + '.');
    el.onclick = function (e) { if (!done && !e.target.closest('button')) finish(el, o); };   // a tap shows it all
    ui.$('lt-ok').onclick = function () {
      finish(el, o);
      var t = o.then;
      if (typeof t === 'function') return t();
      if (t && t.scr) return ui.show(t.scr, t.arg);
      ui.show(t || 'route');
    };
    ui.$('lt-gear').onclick = function () { finish(el, o); ui.show('gear', { back: 'loot' }); };
    if (ui.calm()) return finish(el, o);
    // drops one by one, then the gold, then the bars
    var items = el.querySelectorAll('.lt-it');
    Array.prototype.forEach.call(items, function (x, i) { later(120 * i, function () { x.classList.add('in'); }); });
    if (o.loot.gold) later(200, function () { count(0, o.loot.gold, 700, function (v) { var g = ui.$('lt-gold'); if (g) g.textContent = v + ' gold'; }); });
    Array.prototype.forEach.call(el.querySelectorAll('.lt-xp'), function (x, i) { later(600 + i * 80, function () { fill(x); }); });
    later(2500, function () { finish(el, o); });
    function fill(x) {
      var h = x.getAttribute('data-xp'), H = S.heroes[h], b0 = RPG.expBefore(D, S, h, o.exp), lv = b0.lv, e0 = b0.exp;
      var bar = x.querySelector('.rp-bar i'), n = x.querySelector('.lt-n'), lvEl = x.querySelector('.lt-lv');
      (function seg() {
        if (done) return;
        var need = RPG.need(D, lv), end = lv < H.lv ? need : H.exp, ms = 1300 * Math.max(0.25, (end - e0) / need) / (H.lv - b0.lv + 1);
        count(e0, end, ms, function (v) { if (done) return; bar.style.width = Math.round(Math.min(100, v * 100 / need)) + '%'; n.textContent = v + ' / ' + need; });
        if (lv < H.lv) later(ms + 30, function () {
          lv++; e0 = 0; lvEl.textContent = 'Lv ' + lv; bar.style.width = '0%';
          var up = x.querySelector('.lt-up'); if (up) up.classList.add('in');
          seg();
        });
      })();
    }
  } };
})(typeof window !== 'undefined' ? window : globalThis);
