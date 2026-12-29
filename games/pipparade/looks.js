// Pip Parade Looks (v1.261.0, offline-apps-design/new-ideas/looks-4/NOTES.md): the Garland row on Home. js/looks-auto.js
// saves the pick (og.pipparade.looks.v1) and puts lk-garland-<name> on <html>. Here: the garland (OGCollectArt9.garland)
// hangs across the top of the fight scene, after the floor and before the heroes, so it never covers a unit, a number or
// a tap. Light and dark. Looks never change play.
(function (root) {
  'use strict';
  var doc = root.document, shown = '';
  function name() { var m = /(?:^|\s)lk-garland-([a-z]+)/.exec(doc.documentElement.className); return m ? m[1] : ''; }
  function hang() {
    var sc = doc.getElementById('scene'), A9 = root.OGCollectArt9;
    if (!sc || !A9) return;
    var n = name(), el = sc.querySelector('.pq-gar');
    if (n === shown && (el || !n)) return;
    shown = n;
    if (!n) { if (el) el.remove(); return; }
    if (!el) {
      el = doc.createElement('div'); el.className = 'pq-gar'; el.setAttribute('aria-hidden', 'true');
      var fl = sc.querySelector('.floor');
      if (fl && fl.nextSibling) sc.insertBefore(el, fl.nextSibling); else sc.appendChild(el);
    }
    el.innerHTML = A9.garland(n, 720, true);
  }
  if (root.addEventListener) root.addEventListener('oglook', hang);
  root.PQLooks = { hang: hang, name: name };
})(typeof window !== 'undefined' ? window : globalThis);
