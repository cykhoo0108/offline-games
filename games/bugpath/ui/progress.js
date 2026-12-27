// Bug Path UI: progress at a glance (design offline-apps-design/bugpath-progress, after Pip Swap's world cards).
// A world card: Stages, Swarm and Challenges as bars of segments (one a stage) with n/5, and a gold crown when the
// world is all done (BugPath.worldProgress). A world map: a green tick on each won stage, and chips for stages won and
// challenges won beside the marks chip. Loaded after ui/challenge.js and before ui/home.js (Home reads UI.prog*).
(function () {
  'use strict';
  var UI = window.BugPathUI = window.BugPathUI || {};
  var BP = window.BugPath;
  var CROWN = '<svg class="wcrown" viewBox="0 0 40 30" aria-hidden="true"><path d="M3 26 L6 8 L14 17 L20 4 L26 17 L34 8 L37 26 Z" fill="#f0c060" stroke="#7a5600" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="20" r="2.6" fill="#a33a2f"/></svg>';
  var TICK = '<span class="stok" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  function seg(cls, row, on) { return '<span class="pseg ' + cls + '" aria-hidden="true">' + row.map(function (r) { var c = on(r); return '<i' + (c ? ' class="' + c + '"' : '') + '></i>'; }).join('') + '</span>'; }
  function cnt(n, of) { return '<span class="pc' + (n >= of ? ' full' : '') + '">' + n + '/' + of + '</span>'; }
  UI.prog = function (w) { return BP.worldProgress(UI.save, w); };
  // The rows on an open world card, and the words for its aria-label.
  UI.progRows = function (p) {
    var html = '<div class="wprog">' +
      '<span class="pl">Stages</span>' + seg('s', p.row, function (r) { return r.won ? 'on' : ''; }) + cnt(p.won, p.stages) +
      '<span class="pl">Swarm</span>' + (p.swarmOpen ? seg('m', p.row, function (r) { return r.marks > 0 ? 'on' : ''; }) + cnt(p.swarm, p.stages) : '<span class="poff">win stage ' + p.stages + '</span>') +
      (p.ch ? '<span class="pl">Challenges</span>' + seg('f', p.row.filter(function (r) { return r.flag >= 0; }), function (r) { return r.flag >= 2 ? 'gd' : r.flag === 1 ? 'sv' : ''; }) + cnt(p.chWon, p.ch) : '') +
      '</div>';
    var say = p.won + ' of ' + p.stages + ' stages won, ' + (p.swarmOpen ? p.swarm + ' of ' + p.stages + ' won in Swarm, ' : 'Swarm opens after stage ' + p.stages + ', ') +
      (p.ch ? p.chWon + ' of ' + p.ch + ' challenges won (' + p.chGold + ' gold), ' : '') + (p.done ? 'all done. ' : '');
    return { html: html, say: say };
  };
  UI.progCrown = function (p) { return p.done ? CROWN : ''; };
  UI.stageTick = function (won) { return won ? TICK : ''; };
  // The map's chips: stages won, challenges won (the marks chip sits beside them, ui/home.js markChip).
  UI.progChips = function (p) {
    return '<span class="pchip" role="img" aria-label="' + p.won + ' of ' + p.stages + ' stages won"><b>\u2713</b> ' + p.won + '/' + p.stages + '</span>' +
      (p.ch ? '<span class="pchip" role="img" aria-label="' + p.chWon + ' of ' + p.ch + ' challenges won">' + (UI.CH_FLAG || '') + ' ' + p.chWon + '/' + p.ch + '</span>' : '') +
      (p.done ? '<span class="pchip done" role="img" aria-label="World all done">' + CROWN + '</span>' : '');
  };
})();
