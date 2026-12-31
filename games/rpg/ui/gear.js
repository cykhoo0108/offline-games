// RPG UI: the gear screen (hero tabs, stats with the change shown, weapon / armor / charm slots, the bag, Equip)
// and the Book (Combo Book, items, techs known).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var hero = null, pick = null, back = null, info = null;
  var LBL = { hp: 'HP', atk: 'ATK', def: 'DEF', aim: 'AIM', dodge: 'DODGE', will: 'WILL', en: 'EN' };
  var GRADE = { c: 'Common', r: 'Rare', e: 'Epic', l: 'Legend' };

  ui.itemText = function (id) {
    var D = ui.D, g = D.gear[id];
    if (!g) return (D.items[id] && D.items[id].text) || '';
    var s = RPG.STATS.filter(function (k) { return g[k]; }).map(function (k) { return LBL[k] + ' ' + (g[k] > 0 ? '+' : '') + g[k]; }).join(', ');
    return s + ' · ' + g.slot + (g.who ? ' · ' + g.who.map(ui.name).join(', ') : '');
  };
  // Moves: Hit, Guard and each tech or skill; tap one for its card (what it does, cost, target, never-miss...).
  function moves() {
    var D = ui.D, S = ui.S, ids = ['hit', 'guard'].concat(RPG.known(D, S, hero));
    var h = '<h3 class="rp-h" style="margin-left:12px">Moves <small style="font-size:12px;font-weight:700;text-transform:none;letter-spacing:0">· tap one to read it</small></h3><div class="gr-sk">' +
      ids.map(function (id) { var n = RPG.BASIC[id] ? RPG.BASIC[id].name : D.techs[id].name; return '<button class="rp-btn sm' + (info === id ? ' sel' : '') + '" data-info="' + id + '" type="button" aria-expanded="' + (info === id) + '">' + ui.esc(n) + '</button>'; }).join('') + '</div>';
    var c = info && (RPG.BASIC[info] || RPG.techInfo(D, S, hero, info));
    if (c) h += '<div class="rp-card gr-card" id="gr-card" role="region" aria-label="' + ui.esc(c.name) + '"><h4>' + ui.esc(c.name) + ' <span class="rp-tag">' + c.kind + '</span></h4><p>' + ui.esc(c.text) + '</p><dl>' +
      c.rows.map(function (r) { return '<dt>' + ui.esc(r[0]) + '</dt><dd>' + ui.esc(r[1]) + '</dd>'; }).join('') + '</dl></div>';
    return h;
  }
  function render() {
    var D = ui.D, S = ui.S, el = doc.querySelector('[data-scr="gear"]'), st = RPG.heroStats(D, S, hero), H = S.heroes[hero];
    var diff = pick != null ? RPG.compare(D, S, hero, S.bag[pick]) : {};
    var h = ui.top('Gear', 'Tap a bag item to see the change, then Equip', 'Lv ' + H.lv) +
      '<div class="rp-tabs">' + S.party.map(function (id) { return '<button class="rp-btn sm' + (id === hero ? ' sel' : '') + '" data-ghero="' + id + '" type="button">' + ui.esc(ui.name(id)) + '</button>'; }).join('') + '</div>' +
      '<div class="gr-top"><div class="rp-card gr-art" style="background:' + D.heroes[hero].color + '">' + ui.art.face[hero]('smile') + '</div><div class="rp-card gr-stats"><h3>' + ui.esc(ui.name(hero) + ' · ' + D.heroes[hero].role) + '</h3>' +
      RPG.STATS.map(function (k) { var d = diff[k]; return '<div class="gr-st"><span>' + LBL[k] + '</span><b>' + st[k] + (d ? ' <em class="' + (d < 0 ? 'dn' : 'up') + '">' + (d > 0 ? '+' : '') + d + '</em>' : '') + '</b></div>'; }).join('') +
      (H.guest ? '<div class="gr-st"><span>Guest</span><b>fixed gear, no EXP</b></div>' : '<div class="gr-st"><span>EXP</span><b>' + H.exp + ' / ' + RPG.need(D, H.lv) + '</b></div>') + '</div></div>' +
      moves() + '<div class="gr-slots">' + RPG.SLOTS.map(function (s) {
        var id = H.gear[s], g = id && D.gear[id];
        return '<div class="rp-card rp-line" data-slot="' + s + '"><div><small class="gr-sl">' + s + '</small><b>' + (g ? ui.esc(g.name) : 'Empty') + '</b><small>' + (g ? ui.esc(ui.itemText(id)) : '') + '</small></div>' +
          (g ? '<span class="gr-g g-' + g.grade + '">' + GRADE[g.grade] + '</span>' : '') + '</div>';
      }).join('') + '</div>' +
      '<h3 class="rp-h">Bag (' + S.bag.length + '/' + RPG.BAG + ')</h3><div class="gr-bag">' +
      (S.bag.map(function (id, i) { var g = D.gear[id], ok = RPG.canWear(D, hero, id) && !H.guest; return '<button class="rp-card gr-it' + (pick === i ? ' sel' : '') + (ok ? '' : ' no') + '" data-bag="' + i + '" type="button"><b>' + ui.esc(g.name) + '</b><small>' + ui.esc(g.slot) + '</small></button>'; }).join('') || '<p class="rp-note">The bag is empty.</p>') + '</div>' +
      (pick != null ? '<div class="rp-card gr-cmp">' + ui.esc(D.gear[S.bag[pick]].name + ': ' + ui.itemText(S.bag[pick])) + '</div>' : '') +
      '<div class="rp-row rp-foot"><button class="rp-btn" id="gr-back" type="button">Back</button><button class="rp-btn go" id="gr-eq" type="button"' + (pick != null && RPG.canWear(D, hero, S.bag[pick]) && !H.guest ? '' : ' disabled') + '>Equip</button></div>';
    el.innerHTML = h;
    Array.prototype.forEach.call(el.querySelectorAll('[data-ghero]'), function (b) { b.onclick = function () { hero = b.getAttribute('data-ghero'); pick = null; info = null; render(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-info]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-info'); info = info === id ? null : id; render(); var k = el.querySelector('[data-info="' + id + '"]'); if (k) k.focus(); }; });
    Array.prototype.forEach.call(el.querySelectorAll('[data-bag]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-bag'); pick = pick === i ? null : i; render(); }; });
    ui.$('gr-eq').onclick = function () { if (RPG.equip(D, S, hero, pick)) { ui.save(); ui.toast('Equipped.'); } pick = null; render(); };
    ui.$('gr-back').onclick = goBack;
  }
  function goBack() {
    if (back && back.back) ui.show(back.back, back.arg); else ui.show(typeof back === 'string' ? back : 'route');
  }
  ui.screens.gear = { show: function (arg) { back = arg || 'route'; hero = hero && ui.S.party.indexOf(hero) >= 0 ? hero : ui.S.party[0]; pick = null; info = null; render(); } };

  ui.screens.book = { show: function (arg) {
    var D = ui.D, S = ui.S, el = doc.querySelector('[data-scr="book"]');
    back = arg || 'route';
    var combos = RPG.keys(D.combos).map(function (c) {
      var C = D.combos[c], on = S.book[c];
      return '<div class="rp-card rp-line"><div><b>' + (on ? ui.esc(C.name) : '???') + '</b><small>' + (on ? ui.esc(C.text) : 'Not found yet.') + '</small></div></div>';
    }).join('');
    var items = RPG.keys(S.items).filter(function (i) { return S.items[i] > 0; }).map(function (i) { return '<div class="rp-card rp-line"><div><b>' + ui.esc(D.items[i].name) + ' x' + S.items[i] + '</b><small>' + ui.esc(D.items[i].text || '') + '</small></div></div>'; }).join('');
    var techs = S.party.map(function (h) { return '<div class="rp-card rp-line"><div><b>' + ui.esc(ui.name(h)) + '</b><small>' + RPG.known(D, S, h).map(function (t) { var T = D.techs[t]; return ui.esc(T.name + (T.cost ? ' (' + T.cost + ' EN)' : ' (' + (S.heroes[h].uses[t] || 0) + '/' + T.uses + ')')); }).join(', ') + '</small></div></div>'; }).join('');
    el.innerHTML = ui.top('Book', 'Combos, items and techs', ui.gold()) + '<div class="rp-pad"><h3 class="rp-h">Combo Book</h3>' + combos + '<h3 class="rp-h">Techs and skills</h3>' + techs + '<h3 class="rp-h">Items</h3>' + (items || '<p class="rp-note">No items.</p>') + '</div>' +
      '<div class="rp-row rp-foot"><button class="rp-btn go" id="bk-back" type="button">Back</button></div>';
    ui.$('bk-back').onclick = goBack;
  } };
})(typeof window !== 'undefined' ? window : globalThis);
