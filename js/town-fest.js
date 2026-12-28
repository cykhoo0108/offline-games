// Pip Town (v1.240.0, offline-apps-design/linked-games/cny/DESIGN.md): while Chinese New Year runs, a string of red
// lanterns, firecrackers and mandarins hangs across the sky over your Pip. Looks only: no save, no rule. Linked games
// off, another festival or none, or the clock behind the latest day seen: nothing. Effects off or reduced motion: still.
// Rules: js/link-fest.js; art parts: js/collect-art8.js; styles: css/town.css (.tw-fest).
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, A8 = root.OGCollectArt8, doc = root.document;
  var sky = doc && doc.getElementById('tw-sky');
  if (!L || !L.festSeason || !U || !A8 || !A8.lion || !sky) return;
  // A rope across 360 x 52 with its parts hanging from it, each in its own <g> so the css can sway it.
  function ropeY(x) { return 6 + 16 * Math.sin(Math.PI * x / 180) * (x < 180 ? 1 : .5); }
  function garland() {
    var s = '<path d="M0 6Q45 28 90 22T180 6Q225 14 270 14T360 6" fill="none" stroke="#7a5a1c" stroke-width="1.2"/>', i, x;
    var parts = [A8.lantern, A8.cracker, A8.orange, A8.lantern, A8.packet, A8.lantern, A8.cracker, A8.orange, A8.lantern];
    for (i = 0; i < parts.length; i++) {
      x = 20 + i * 40;
      var f = parts[i], lan = f === A8.lantern;
      s += '<g>' + f(x, ropeY(x) + (lan ? 13 : 9), lan ? .9 : 1.1, true) + '</g>';
    }
    return '<svg class="tw-fest" viewBox="0 0 360 52" preserveAspectRatio="xMidYMin meet" aria-hidden="true">' + s + '</svg>';
  }
  function draw() {
    var f = L.festSeason(U.store()), old = sky.querySelector('.tw-fest'), show = !!(f.on && !f.clock && f.now && f.now.id === 'cny');
    if (old) old.parentNode.removeChild(old);
    doc.documentElement.classList.toggle('tw-cny', show);
    if (!show) return;
    sky.insertAdjacentHTML('beforeend', garland());
    sky.querySelector('.tw-fest').classList.toggle('calm', U.calm());
  }
  draw();
  root.addEventListener('pageshow', draw);
})(typeof window !== 'undefined' ? window : globalThis);
