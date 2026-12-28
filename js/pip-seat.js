// Your Pip on seats and chips (v1.230.0, Linked games Phase 5.1, offline-apps-design/linked-games/phase5-1/NOTES.md P4):
// the Pip from Pip Town in its hat, coat and badge (js/town-art.js) for Pip Flip's person seat, the Pip Rails round chip
// and the two-player turn lines. Looks only: no game reads it. Linked games off, or no js/link.js / js/town-art.js:
// '' (the page looks as before). Decoration for screen readers (aria-hidden): the words next to it say who it is.
//   el.innerHTML = OGPipSeat.html() + 'Your move';     Styles: css/pip-seat.css.
(function (root) {
  'use strict';
  var cache = null, at = 0;
  function wear() {
    var L = root.OGLink, A = root.OGTownArt, st = null;
    if (!L || !L.wearOf || !A) return null;
    try { st = root.localStorage; } catch (e) { return null; }
    var now = Date.now();
    if (cache && now - at < 2000) return cache.on ? cache.w : null;   // read once a moment, not once a render
    try { var s = L.read(st); cache = { on: !!s.on, w: L.wearOf(s) }; at = now; } catch (e) { return null; }
    return cache.on ? cache.w : null;
  }
  function html(cls) {
    var w = wear();
    return w ? '<span class="pip-seat' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + root.OGTownArt.pip(w, {}) + '</span>' : '';
  }
  root.OGPipSeat = { html: html, on: function () { return !!wear(); } };
})(typeof window !== 'undefined' ? window : globalThis);
