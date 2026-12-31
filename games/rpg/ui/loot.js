// RPG UI: the loot screen after a won fight, a chest or a job: fixed items with grade tags, gold, EXP bars and
// level-ups (with techs learned). o: { title, note, loot: { items, gold }, exp, ups, then } where then is a screen
// name, { scr, arg } or a function.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var GRADE = { c: 'Common', r: 'Rare', e: 'Epic', l: 'Legend' };
  var cur = null;
  ui.loot = function (o) { cur = o; ui.save(); ui.show('loot'); };
  ui.screens.loot = { show: function () {
    var D = ui.D, S = ui.S, o = cur, el = doc.querySelector('[data-scr="loot"]'), count = {};
    (o.loot.items || []).forEach(function (i) { count[i] = (count[i] || 0) + 1; });
    var rows = RPG.keys(count).map(function (id) {
      var g = D.gear[id];
      return '<div class="rp-card rp-line lt-it"><div><b>' + ui.esc(ui.name(id)) + (count[id] > 1 ? ' x' + count[id] : '') + '</b><small>' + ui.esc(ui.itemText(id)) + '</small></div>' +
        (g ? '<span class="gr-g g-' + g.grade + '">' + GRADE[g.grade] + '</span>' : '<span class="gr-g g-c">Item</span>') + '</div>';
    });
    if (o.loot.gold) rows.push('<div class="rp-card rp-line lt-it"><div><b>' + o.loot.gold + ' gold</b></div></div>');
    var ups = {};
    (o.ups || []).forEach(function (u) { ups[u.hero] = u; });
    var bars = o.exp != null ? S.party.map(function (h) {
      var H = S.heroes[h], u = ups[h];
      return '<div class="rp-card lt-xp"><b>' + ui.esc(ui.name(h)) + ' · Lv ' + H.lv + '</b>' + (u ? ' <span class="rp-tag up">Level up!</span>' : '') +
        ui.bar(H.exp, RPG.need(D, H.lv), 'xp') + '<small>+' + o.exp + ' EXP · ' + H.exp + ' / ' + RPG.need(D, H.lv) +
        (u && u.learned.length ? ' · learned ' + u.learned.map(ui.name).join(', ') : '') + '</small></div>';
    }).join('') : '';
    el.innerHTML = ui.top(o.title || 'Loot', 'Fixed loot · the same every time', ui.gold()) +
      '<div class="lt-art">' + ui.art.place.chest().replace(/^/, '<svg viewBox="0 0 60 60" class="lt-chest" aria-hidden="true">' + root.RPGArt.defs()) + '</svg></div>' +
      '<div class="rp-pad">' + (o.note ? '<div class="rp-card rp-msg">' + ui.esc(o.note) + '</div>' : '') + (rows.join('') || '<p class="rp-note">Nothing here.</p>') + bars + '</div>' +
      '<div class="rp-row rp-foot"><button class="rp-btn" id="lt-gear" type="button">Gear</button><button class="rp-btn go" id="lt-ok" type="button">OK</button></div>';
    ui.say('Got ' + (RPG.keys(count).map(ui.name).join(', ') || 'nothing') + (o.loot.gold ? ', ' + o.loot.gold + ' gold' : '') + (o.exp ? ', ' + o.exp + ' EXP' : '') + '.');
    ui.$('lt-ok').onclick = function () {
      var t = o.then;
      if (typeof t === 'function') return t();
      if (t && t.scr) return ui.show(t.scr, t.arg);
      ui.show(t || 'route');
    };
    ui.$('lt-gear').onclick = function () { ui.show('gear', { back: 'loot' }); };
  } };
})(typeof window !== 'undefined' ? window : globalThis);
