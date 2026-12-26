// Pip Swap screens: progress at a glance (offline-apps-design/pipswap-progress). Markup only, read by ui/map.js.
// A world card's tiers (Easy 10/10, Medium 5/5, Hard 2/5 as bars of segments), its two bosses, stars and a crown when
// every level is won; a won stage's tick and star pill on the map. Rules come from E.tierWon (ps-tiers.js).
(function (root) {
  'use strict';
  var ui = root.PipSwapUI, E = ui.E;
  var STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z';
  function star(on) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR + '" fill="' + (on ? '#f0b400' : '#fffdf7') + '" stroke="' + (on ? '#7a5600' : '#a59c8c') + '" stroke-width="2" stroke-linejoin="round"/></svg>'; }
  var TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  var CROWN = '<svg class="crown" viewBox="0 0 40 30" aria-hidden="true"><path d="M3 26 L6 8 L14 17 L20 4 L26 17 L34 8 L37 26 Z" fill="#f0c060" stroke="#7a5600" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="20" r="2.6" fill="#a33a2f"/></svg>';
  var TIERS = [['easy', 'Easy', 't-e'], ['medium', 'Medium', 't-m'], ['hard', 'Hard', 't-h']];
  function seg(cls, n, tot) { var s = '<span class="seg ' + cls + '" aria-hidden="true">'; for (var i = 0; i < tot; i++) s += i < n ? '<i class="on"></i>' : '<i></i>'; return s + '</span>'; }
  // the card's progress rows and foot; t from E.tierWon
  function cardBody(t) {
    var rows = TIERS.map(function (x) { var v = t[x[0]]; return '<span class="tl">' + x[1] + '</span>' + seg(x[2], v[0], v[1]) + '<span class="tc' + (v[0] === v[1] ? ' full' : '') + '">' + v[0] + '/' + v[1] + '</span>'; }).join('');
    var chips = t.boss.map(function (w, k) { return '<span class="bchip' + (w ? ' won' : '') + '">' + (w ? '\u2713' : '\u2605') + ' Boss ' + (k + 1) + '</span>'; }).join('');
    return '<div class="wtiers">' + rows + '</div><div class="wfoot">' + chips + '<span class="wsr">\u2605 ' + t.stars + '/' + t.max + '</span></div>';
  }
  function cardWords(t) {
    return 'Easy ' + t.easy[0] + ' of ' + t.easy[1] + ', medium ' + t.medium[0] + ' of ' + t.medium[1] + ', hard ' + t.hard[0] + ' of ' + t.hard[1] + ' won. ' +
      'Boss 1 ' + (t.boss[0] ? 'beaten' : 'not beaten') + ', Boss 2 ' + (t.boss[1] ? 'beaten' : 'not beaten') + '. ' + t.stars + ' of ' + t.max + ' stars.' + (t.all ? ' Every level won.' : '');
  }
  // a won stage: a tick at its top left and a pill of 3 stars under it
  function nodeMarks(st) { var s = '<span class="ok" aria-hidden="true">' + TICK + '</span><span class="sp" aria-hidden="true">'; for (var i = 0; i < 3; i++) s += star(i < st); return s + '</span>'; }
  ui.cardBody = cardBody; ui.cardWords = cardWords; ui.nodeMarks = nodeMarks; ui.CROWN = CROWN;
})(window);
