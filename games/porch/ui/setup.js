// Pip Porch screens, part 2: setup (how you sit, names, play style, deck, categories, switches) and the open-talk box.
(function (root) {
  'use strict';
  var ui = root.PorchUI, P = ui.P, $ = ui.$, esc = ui.esc, A = root.PorchArt.icon;
  var MODES = [
    { id: 'pass', name: 'Pass the phone', sub: '2-8, take turns', icon: A.phone },
    { id: 'face', name: 'Face to face', sub: '2, phone flat', icon: A.table },
    { id: 'solo', name: 'Solo journal', sub: '1, a card a day', icon: A.book }
  ];
  var SW = [
    { k: 'soft', name: 'Soft mode', sub: 'Hides the deep cards', talk: 1 },
    { k: 'order', name: 'Levels in order', sub: 'First Look, then Open Up, then Look Back', talk: 1 },
    { k: 'timer', name: 'Answer timer', sub: '60 s on each card, just a nudge', talk: 1 },
    { k: 'back', name: 'Porch Lamp card back', sub: '', lamp: 1 }
  ];
  var STYLES = [
    { id: 'group', name: 'Group', sub: 'One reads, everyone answers' },
    { id: 'pairs', name: 'Pairs', sub: 'One reads, the next answers' }
  ];
  var CK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function deckNote() {
    var d = ui.set.deck, n = 0;
    for (var lv = 1; lv <= 3; lv++) n += P.pool(lv, d, false).length;
    return (d === 'family' ? 'Family: no love, money or loss. ' : 'Adults: love, intimacy, money and loss too. Kind, never graphic. ') + n + ' cards.';
  }
  // The categories of this deck, as chips with a count (all levels, Soft mode aside), and the short-level line.
  function cats() {
    var s = ui.set, counts = {};
    for (var lv = 1; lv <= 3; lv++) P.pool(lv, s.deck, false).forEach(function (id) { var k = P.card(id).cat; counts[k] = (counts[k] || 0) + 1; });
    $('cats').innerHTML = P.cats(s.deck).map(function (c) {
      var on = s.off.indexOf(c.k) < 0;
      return '<button class="cat" type="button" data-cat="' + c.k + '" aria-pressed="' + on + '"><span class="ck">' + CK + '</span><b>' + esc(c.name) + '</b>' +
        (c.adults ? '<em>18+</em>' : '') + '<small aria-label="' + (counts[c.k] || 0) + ' cards">' + (counts[c.k] || 0) + '</small></button>';
    }).join('');
    var shown = P.cats(s.deck).map(function (c) { return c.k; });
    $('b-allon').hidden = !s.off.some(function (k) { return shown.indexOf(k) >= 0 && P.OFF_AT_FIRST.indexOf(k) < 0; });
    var sh = P.short(s.deck, s.soft, s.off);
    $('cats-short').hidden = !sh.length;
    $('cats-short').textContent = sh.map(ui.shortLine).join(' ');
  }
  // One gentle line for a short level: how many cards are on, and the light topics that fill in.
  ui.shortLine = function (x) {
    var fill = x.fill.map(P.catName);
    return P.LEVELS[x.lv - 1].name + ' has ' + (x.have ? 'only ' + x.have + (x.have === 1 ? ' card' : ' cards') : 'no cards') + ' on.' +
      (fill.length ? ' ' + fill.join(' and ') + ' cards fill in there.' : ' Its cards will come round again.');
  };
  function render() {
    var s = ui.set, solo = s.mode === 'solo';
    $('modes').innerHTML = MODES.map(function (m) {
      return '<button class="mode" type="button" role="radio" data-mode="' + m.id + '" aria-checked="' + (s.mode === m.id) + '">' + m.icon + '<b>' + m.name + '</b><small>' + m.sub + '</small></button>';
    }).join('');
    $('su-names-s').hidden = solo;
    $('su-style-s').hidden = s.mode !== 'pass';
    var st = ui.style();
    $('styles').innerHTML = STYLES.map(function (x) {
      return '<button class="style" type="button" role="radio" data-style="' + x.id + '" aria-checked="' + (st === x.id) + '"><b>' + x.name + '</b><small>' + x.sub + '</small></button>';
    }).join('');
    $('style-note').textContent = s.style ? (st === 'group' ? 'The card goes round the table, then the phone moves on.' : 'Two at a time: the one who answers reads next.') :
      'Picked for ' + s.names.length + ' players. Tap to change.';
    var face = s.mode === 'face', names = face ? s.names.slice(0, 2) : s.names;
    while (names.length < 2) names.push('Player ' + (names.length + 1));
    $('names').innerHTML = names.map(function (n, i) {
      return '<span class="chip" role="listitem"><i style="background:' + ui.SEAT[i] + '"></i><span>' + esc(n) + '</span>' +
        '<button type="button" data-rm="' + i + '" aria-label="Remove ' + esc(n) + '">\u00d7</button></span>';
    }).join('');
    var spare = names.some(function (n) { return /^Player \d+$/.test(n); });   // a placeholder seat can still take a name
    $('addname').hidden = face ? !spare : names.length >= P.MAX_NAMES && !spare;
    $('name-in').placeholder = names.length < 2 ? 'Add a name' : 'Add a name (' + names.length + ' of ' + P.MAX_NAMES + ')';
    Array.prototype.forEach.call(document.querySelectorAll('[data-deck]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-deck') === s.deck)); });
    $('deck-note').textContent = deckNote();
    cats();
    var lamp = ui.lampOpen();
    $('sws').innerHTML = SW.map(function (w) {
      if (w.talk && solo) return '';
      var on = w.k === 'back' ? s.back === 'lamp' && lamp : !!s[w.k], sub = w.k === 'back' ? (lamp ? 'Shows when a card is drawn' : 'Finish a talk, or 3 journal days, to open it') : w.sub;
      return '<div class="sw-row" data-sw="' + w.k + '"><span><b id="sw-' + w.k + '">' + w.name + '</b><small>' + sub + '</small></span>' +
        '<button class="sw" type="button" role="switch" aria-checked="' + on + '" aria-labelledby="sw-' + w.k + '"' + (w.k === 'back' && !lamp ? ' disabled' : '') + '><i></i></button></div>';
    }).join('');
    $('b-start').textContent = solo ? 'Open the journal' : 'Start the talk';
    var S = ui.S;
    $('resume').hidden = !S;
    if (S) $('resume-t').textContent = P.LEVELS[S.lv - 1].name + ', ' + S.answered + (S.answered === 1 ? ' card' : ' cards') + ' so far, ' + S.names.join(', ') + '.';
  }
  ui.render.setup = render;

  function addName() {
    var inp = $('name-in'), t = inp.value.replace(/\s+/g, ' ').trim().slice(0, P.NAME_LEN);
    if (!t) { inp.focus(); return; }
    if (ui.set.names.length >= P.MAX_NAMES) return;
    // A placeholder name (Player 1, Player 2) is replaced first, then names are added.
    var i = -1;
    ui.set.names.forEach(function (n, k) { if (i < 0 && /^Player \d+$/.test(n)) i = k; });
    if (i >= 0) ui.set.names[i] = t; else ui.set.names.push(t);
    inp.value = ''; ui.save(); render(); $('name-in').focus();
  }
  ui.setupEvents = function () {
    $('modes').addEventListener('click', function (e) {
      var b = e.target.closest('[data-mode]'); if (!b) return;
      ui.set.mode = b.getAttribute('data-mode'); ui.save(); render();
    });
    $('modes').addEventListener('keydown', function (e) {
      var i = ['pass', 'face', 'solo'].indexOf(ui.set.mode), d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); ui.set.mode = ['pass', 'face', 'solo'][(i + d + 3) % 3]; ui.save(); render();
      document.querySelector('[data-mode="' + ui.set.mode + '"]').focus();
    });
    $('names').addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm]'); if (!rm) return;
      var names = ui.set.names, i = +rm.getAttribute('data-rm');
      if (names.length > 2) names.splice(i, 1);
      else names[i] = 'Player ' + (i + 1);   // two seats always: a removed name goes back to its placeholder
      ui.save(); render(); $('name-in').focus();
    });
    $('styles').addEventListener('click', function (e) {
      var b = e.target.closest('[data-style]'); if (!b) return;
      ui.set.style = b.getAttribute('data-style'); ui.save(); render();
      document.querySelector('[data-style="' + ui.set.style + '"]').focus();
    });
    $('styles').addEventListener('keydown', function (e) {
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key) < 0) return;
      e.preventDefault(); ui.set.style = ui.style() === 'group' ? 'pairs' : 'group'; ui.save(); render();
      document.querySelector('[data-style="' + ui.set.style + '"]').focus();
    });
    $('cats').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      var k = b.getAttribute('data-cat'), off = ui.set.off, i = off.indexOf(k);
      if (i >= 0) off.splice(i, 1); else off.push(k);
      ui.save(); render();
      document.querySelector('[data-cat="' + k + '"]').focus();
    });
    $('b-allon').addEventListener('click', function () {
      var shown = P.cats(ui.set.deck).map(function (c) { return c.k; });
      // the 18+ ones stay as they were for Adults, and opt-in ones (Faith) stay as picked
      ui.set.off = ui.set.off.filter(function (k) { return shown.indexOf(k) < 0 || P.OFF_AT_FIRST.indexOf(k) >= 0; });
      ui.save(); render(); $('cats').querySelector('.cat').focus();
    });
    $('addname').addEventListener('submit', function (e) { e.preventDefault(); addName(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-deck]'), function (b) {
      b.addEventListener('click', function () { ui.set.deck = b.getAttribute('data-deck'); ui.save(); render(); });
    });
    $('sws').addEventListener('click', function (e) {
      var row = e.target.closest('[data-sw]'); if (!row) return;
      var k = row.getAttribute('data-sw');
      if (k === 'back') { if (!ui.lampOpen()) return; ui.set.back = ui.set.back === 'lamp' ? 'plain' : 'lamp'; }
      else ui.set[k] = !ui.set[k];
      ui.save(); render();
      var sw = document.querySelector('[data-sw="' + k + '"] .sw'); if (sw) sw.focus();
    });
    $('b-start').addEventListener('click', function () {
      if (ui.set.mode === 'solo') { ui.go('journal'); return; }
      var go = function () { ui.newTalk(); };
      if (ui.S) ui.ask('Start a new talk?', 'The open talk ends. Nothing is kept from it.', 'New talk', go); else go();
    });
    $('b-resume').addEventListener('click', function () { ui.resume(); });
    $('b-drop').addEventListener('click', function () {
      ui.ask('End this talk?', 'It closes with no stamp. Your journal is not touched.', 'End it', function () { ui.S = null; ui.save(); render(); });
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
