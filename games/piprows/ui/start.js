// Pip Rows screens, last part: open the page. A saved game goes on where it was; else the setup screen.
(function (root) {
  'use strict';
  var U = root.PipRowsUI;
  var s = U.load(), q = root.location && root.location.search || '';
  if (s) U.S = s;
  // ?daily (a link a player keeps): today's daily; the address drops it.
  if (/[?&]daily\b/.test(q)) {
    try { root.history.replaceState(null, '', root.location.pathname + root.location.hash); } catch (e) { /* ignore */ }
    U.setup(); U.daily();
  } else if (s && U.TABLE.indexOf(s.mode) >= 0) U.openTable();
  else if (s) { if (s.G.over) U.end(); else U.play(); }
  else U.setup();
  root.addEventListener('pagehide', function () { U.save(); });
  root.document.addEventListener('DOMContentLoaded', function () { U.arm(U.cur); });   // js/app.js loads after this file
})(typeof window !== 'undefined' ? window : globalThis);
