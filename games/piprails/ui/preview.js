// Pip Rails UI, part 3c: the map preview (v1.220.0). On the world step, 'See the whole map' opens the world's real map
// full screen, Day or Night, drawn by the board's own renderer (U.drawMap), read-only. Pinch or drag to look closer
// (U.panZoom, ui/zoom.js), or the + and - buttons; close with X, Esc, a tap outside the panel or Back.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, $ = U.$;
  var world = null, side = 'A', cur = null, F = null, pz = null, opener = null;
  function setVB(v) { cur = v.slice(); $('mv-map').setAttribute('viewBox', v.map(function (n) { return Math.round(n * 1000) / 1000; }).join(' ')); }
  // the map as big as the box allows, at its own shape (so a finger's move maps 1:1 onto the viewBox)
  function fit() {
    if (!U.isOpen('mapview') || !F) return;
    var r = $('mv-box').getBoundingClientRect(), a = F[2] / F[3], w = Math.max(10, Math.min(r.width, r.height * a));
    $('mv-map').style.width = Math.floor(w) + 'px';
    $('mv-map').style.height = Math.floor(w / a) + 'px';
  }
  function draw() {
    var was = R.MAP_ID, svg = $('mv-map');
    R.use(R.mapOf(world, side));
    U.drawMap(svg, null, {});
    F = U.viewBox();
    var name = R.MAPS[world].name, rule = U.MAPINFO[world] ? U.MAPINFO[world][0] : '';
    R.use(was);
    setVB(F);
    $('mapview-h').textContent = name + ' \u00b7 ' + side + ' ' + U.SIDE_INFO[side][0];
    svg.setAttribute('aria-label', 'The whole map of ' + name + ', ' + U.SIDE_INFO[side][0] + (rule ? ' (' + rule + ')' : '') + ': stops, landmarks, flyovers and the 4 start stops.');
    Array.prototype.forEach.call(document.querySelectorAll('#mv-side [data-mvside]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mvside') === side)); });
    fit();
  }
  U.openMapView = function (w, sd) {
    world = w; side = sd || 'A';
    opener = document.activeElement;
    U.open('mapview');
    draw();
    $('mapview-x').focus();
    if (window.OGBack) OGBack.set(U.closeMapView);   // Back closes the sheet, not the setup screen
  };
  U.closeMapView = function () {
    if (!U.isOpen('mapview')) return;
    U.close('mapview');
    if (window.OGBack && U.backFn) OGBack.set(U.backFn);
    if (opener && opener.offsetParent) opener.focus();
    opener = null;
  };
  U.wireMapView = function () {
    $('b-mapview').addEventListener('click', function () { U.openMapView(U.carMapId(), U.setupSide()); });
    $('mapview-x').addEventListener('click', U.closeMapView);
    $('mapview').addEventListener('click', function (e) { if (e.target === $('mapview')) U.closeMapView(); });
    $('mv-side').addEventListener('click', function (e) { var b = e.target.closest('[data-mvside]'); if (b) { side = b.getAttribute('data-mvside'); draw(); } });
    pz = U.panZoom($('mv-map'), { on: function () { return U.isOpen('mapview'); }, get: function () { return cur; }, set: setVB, full: function () { return F; }, wheel: true });
    $('mv-in').addEventListener('click', function () { pz.zoom(1 / 1.5); });
    $('mv-out').addEventListener('click', function () { pz.zoom(1.5); });
    window.addEventListener('resize', fit);
  };
})(typeof window !== 'undefined' ? window : globalThis);
