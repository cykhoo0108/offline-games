// Missed dailies on a game page (v1.228.0, Linked games Phase 4): the Passport's Play opens games/<id>/?late=YYYY-MM-DD
// with a ticket bought there (js/link-town.js buyLate). If the ticket is still open, the page plays that day's daily
// as a late one: the game puts extra.late on its win, and the Passport gives that day a late stick (no daily tick, no
// daily pay). No ticket or Linked games off: nothing happens, the page opens as usual. Used by Sudoku, the Latin trio
// (js/latin-ui.js) and Target Sums.
//   var late = OGLinkLate.ticket('sudoku');   // null, or { day: '2026-12-25', date: Date, name: 'Fri 25 Dec' }
//   late.code = <the daily code you start>;  ... on a win: if (OGLinkLate.is(late, S.code)) extra.late = late.day;
(function (root) {
  'use strict';
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function name(day) { var p = day.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
  function ticket(game) {
    var L = root.OGLink, q = null, st = null;
    try { q = new URLSearchParams(root.location.search).get('late'); st = root.localStorage; } catch (e) { return null; }
    if (!L || !L.lateTicket || !q || !/^\d{4}-\d\d-\d\d$/.test(q)) return null;
    try { root.history.replaceState(null, '', root.location.pathname); } catch (e) { /* a reload just opens the page */ }
    if (L.lateTicket(st, game) !== q) return null;
    var p = q.split('-');
    return { day: q, date: new Date(+p[0], +p[1] - 1, +p[2], 12), name: name(q), code: '' };
  }
  function is(late, code) { return !!late && !!late.code && late.code === code; }
  root.OGLinkLate = { ticket: ticket, is: is, name: name };
})(typeof window !== 'undefined' ? window : globalThis);
