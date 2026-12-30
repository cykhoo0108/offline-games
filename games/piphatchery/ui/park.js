// Pip Hatchery UI, part 4: the Park panel. The 10 x 10 map (a grid of buttons), the ghost shape for pens, huts and
// Big Builds (tap, Turn, Flip, Place; keys), laying paths, and tracing the tour on park day.
(function (root) {
  'use strict';
  var U = root.HatchUI, H = U.H, Art = U.Art, D = H.D, $ = U.$, N = H.N;

  // What is being placed now: { what, q (place queue index) | pen (beast kind) } or null.
  U.placing = function () {
    var s = U.me(), G = U.G;
    if (!s || !G || G.phase !== 'turns' && G.phase !== 'park') return null;
    if (U.sel.pen && s.rs && s.rs.hatch > 0) return { what: 'pen:' + U.sel.pen, pen: U.sel.pen };
    if (s.place.length) return { what: s.place[0], q: 0 };
    return null;
  };
  function ghost(pl) {
    var g = U.sel.ghost;
    if (!g || g.what !== pl.what) {
      var spots = H.spots(U.me().g, H.shapeOf(pl.what)), sp = spots[0];
      g = U.sel.ghost = sp ? { what: pl.what, rot: sp.rot, flip: sp.flip, x: sp.x, y: sp.y } : { what: pl.what, rot: 0, flip: false, x: 0, y: 0 };
    }
    var cells = H.shape(H.shapeOf(pl.what), g.rot, g.flip), sz = H.size(cells);
    g.x = Math.max(0, Math.min(N - sz.w, g.x)); g.y = Math.max(0, Math.min(N - sz.h, g.y));
    var at = cells.map(function (p) { return H.idx(p[0] + g.x, p[1] + g.y); });
    return { cells: at, ok: !!H.fitsAt(U.me().g, cells, g.x, g.y), any: H.spots(U.me().g, H.shapeOf(pl.what)).length > 0 };
  }
  U.ghostNow = function () { var pl = U.placing(); return pl ? ghost(pl) : null; };
  function dayTour() { var G = U.G, s = U.me(); return !!(G && G.phase === 'park' && s.park && s.park.step === 'tour'); }
  function touring() { return dayTour() && (U.sel.trace || U.me().P === 0); }
  U.touring = touring;
  function laying() { var G = U.G, s = U.me(); return s.P > 0 && (G.phase === 'turns' || dayTour()); }

  // Path joins: which sides of a path square link to a path or a building (for the drawing).
  function joins(s, i) {
    var x = i % N, y = Math.floor(i / N), out = '';
    [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]].forEach(function (d) {
      var nx = x + d[1], ny = y + d[2];
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) { if (H.exitAt(i) >= 0 && D.EXITS[H.exitAt(i)].side.toLowerCase() === d[0]) out += ' j' + d[0]; return; }
      var v = s.g[ny * N + nx];
      if (v === '+' || (H.isBld(v) && !s.b[v].lost)) out += ' j' + d[0];
    });
    return out;
  }
  // The map. opts: { ghost: {cells, ok}, lit: [cells], tour: [nodes], read: true (no taps), light: [cells] }
  U.mapHTML = function (s, o) {
    o = o || {};
    var gh = o.ghost ? o.ghost.cells : [], lit = o.lit || [], tour = o.tour || [], light = o.light || [], h = '';
    var first = {};
    s.b.forEach(function (b, bi) { if (!b.lost) first[Math.min.apply(null, b.cells)] = bi; });
    for (var i = 0; i < N * N; i++) {
      var v = s.g[i], cls = 'cell', inner = '', label = '';
      var x = i % N, y = Math.floor(i / N);
      if (v === '#') { cls += ' rock'; label = 'rock'; inner = Art.rock(); }
      else if (v === '~') { cls += ' water'; label = 'stream'; }
      else if (v === '=') { cls += ' bridge'; label = 'bridge'; }
      else if (v === '+') { cls += ' path' + joins(s, i) + (s.g[i] === '+' && D.MAPS[s.map].bridges.some(function (p) { return H.idx(p[0], p[1]) === i; }) ? ' onbridge' : ''); label = 'path'; }
      else if (H.isBld(v)) {
        var b = s.b[v];
        cls += ' bld k-' + b.k + (b.x && b.k !== 'gate' && first[i] === v ? ' toured' : '');
        ['n', 'e', 's', 'w'].forEach(function (d, k) { var j = [i - N, i + 1, i + N, i - 1][k], ok = d === 'e' ? x < N - 1 : d === 'w' ? x > 0 : true; if (!ok || s.g[j] !== v) cls += ' b' + d; });
        label = b.k === 'gate' ? 'Gate' : b.k === 'pen' ? H.BEAST[b.id].name + ' pen, ' + s.bz[b.id].live + ' beasts' : b.k === 'build' ? H.BUILD[b.id].name : D.ATTR[b.k].name;
        if (b.x && b.k !== 'gate') label += ', toured';
        if (first[i] === v) inner = b.k === 'gate' ? Art.ic('gate', 22) : b.k === 'pen' ? Art.penArt(b.id, s.bz[b.id].live) : Art.ic(b.k === 'build' ? 'build' : b.k, 20);
      } else label = 'empty';
      if (gh.indexOf(i) >= 0) cls += ' ghost' + (o.ghost.ok ? ' ok' : ' bad');
      if (lit.indexOf(i) >= 0) cls += ' lit';
      if (light.indexOf(i) >= 0) cls += ' light';
      var node = H.nodeOf(s, i), ti = node ? tour.indexOf(node) : -1;
      if (ti >= 0) { cls += ' tour'; inner += '<b class="tn">' + (ti + 1) + '</b>'; }
      var ex = H.exitAt(i);
      h += '<button type="button" class="' + cls + '" data-cell="' + i + '" aria-label="' + String.fromCharCode(65 + x) + (y + 1) + ' ' + label + (ex >= 0 ? ', next to Exit ' + D.EXITS[ex].v : '') + '"' + (o.read ? ' tabindex="-1"' : '') + '>' + inner + '</button>';
    }
    var exits = D.EXITS.map(function (e, k) {
      var on = s.exits[k], inTour = tour.indexOf('e' + k) >= 0;
      return '<button type="button" class="pexit s' + e.side + (on ? ' circled' : '') + (inTour ? ' tour' : '') + '" data-exit="' + k + '" style="--x:' + e.x + ';--y:' + e.y + '" aria-label="Exit ' + e.v + (on ? ', circled' : '') + '"' + (o.read ? ' tabindex="-1"' : '') + '>' + e.v + '</button>';
    }).join('');
    return '<div class="map' + (o.read ? ' read' : '') + '" role="group" aria-label="Park map">' + '<div class="grid">' + h + '</div>' + exits + '</div>';
  };

  U.renderPark = function () {
    var s = U.me(), G = U.G, el = $('pn-park'), pl = U.placing(), h = '<h2 class="ph-h">Park <small>' + D.MAPS[s.map].name + '</small></h2>';
    if (G.phase === 'draft') { el.innerHTML = h + U.mapHTML(s, { read: true }); return; }
    var map = '';
    if (touring()) {
      var route = U.sel.tour || ['b0'], ok = H.tourOk(s, route), v = H.tourValue(s, route), adj = H.graph(s);
      var next = [];
      for (var i = 0; i < N * N; i++) { var n = H.nodeOf(s, i); if (n && H.tourNext(s, route, n, adj)) next.push(i); }
      h += '<p class="say" aria-live="polite">Tour: tap from the Gate along paths. ' + (ok ? '+' + v.cheer + ' Cheers' + (v.exit >= 0 ? ' &middot; ends at Exit ' + D.EXITS[v.exit].v : '') : 'End at a building or an open exit.') + '</p>';
      map = U.mapHTML(s, { tour: route, lit: next }); h += SLOT;
      h += '<div class="ctrl"><button class="btn" type="button" id="pk-best">Best tour</button><button class="btn" type="button" id="pk-clear">Clear</button></div>' +
        '<button class="btn primary confirm" type="button" id="pk-walk"' + (ok ? '' : ' disabled') + '>Walk this tour</button>';
    } else if (pl) {
      var gh = ghost(pl);
      h += '<p class="say" aria-live="polite">Place: <b>' + H.nameOf(pl.what) + '</b>. Tap the map, then Turn, Flip, Place.' + (gh.any ? '' : ' No room for it.') + '</p>';
      map = U.mapHTML(s, { ghost: gh }); h += SLOT;
      h += '<div class="ctrl"><button class="btn" type="button" id="pk-turn">' + Art.ic('turn', 18) + ' Turn</button><button class="btn" type="button" id="pk-flip">' + Art.ic('flip', 18) + ' Flip</button>' +
        '<button class="btn" type="button" id="pk-skip">' + (pl.pen ? 'Cancel' : 'Skip it') + '</button></div>' +
        '<button class="btn primary confirm" type="button" id="pk-place"' + (gh.ok ? '' : ' disabled') + '>Place it here</button>';
    } else {
      var lit = [];
      if (laying()) s.g.forEach(function (x, i) { if (H.canPath(s.g, i)) lit.push(i); });
      h += '<p class="say" aria-live="polite">' + (laying() ? 'Tap a lit square to lay a path (' + s.P + ' left). Paths join at most 2.' : H.pathCount(s) + ' paths on the map.') + '</p>';
      map = U.mapHTML(s, { lit: lit }); h += SLOT;
      if (dayTour()) h += '<button class="btn primary confirm" type="button" id="pk-trace">Trace the tour</button>';
    }
    var keep = zoomEl ? [zoomEl.scrollLeft, zoomEl.scrollTop] : null;
    el.innerHTML = h;
    putMap(el, map, keep);
  };

  // Zoom (review HATCH-1, js/grid-zoom.js): squares under 44 px get a Zoom by the Park heading; zoomed they are 46 px
  // and the exits 44 px, and the map pans (drag) inside its place; two fingers spread or pinch to zoom. The map lives
  // in one box the zoom wraps (mapEl), put back in place after each draw, with its scroll kept.
  var SLOT = '<div id="pk-slot"></div>', mapEl = null, zoomEl = null;
  function zoomCell(on) {
    mapEl.classList.toggle('pk-zoomed', on);
    if (on) mapEl.style.setProperty('--cell', root.GridZoom.TARGET + 'px'); else mapEl.style.removeProperty('--cell');
  }
  function putMap(el, map, keep) {
    var slot = el.querySelector('#pk-slot');
    if (!slot) return;
    if (!mapEl) {
      mapEl = document.createElement('div');
      mapEl.className = 'pk-map';
      slot.parentNode.replaceChild(mapEl, slot);
      U.zoom = root.GridZoom ? GridZoom.mount({ id: 'piphatchery', content: mapEl, cell: '.cell', apply: zoomCell, pinch: true,
        host: el.querySelector('.ph-h'), sel: function () { return mapEl.querySelector('.cell.ghost'); } }) : null;
      zoomEl = U.zoom ? U.zoom.view : null;
    } else slot.parentNode.replaceChild(zoomEl || mapEl, slot);
    mapEl.innerHTML = map;
    if (!U.zoom) return;
    var hd = el.querySelector('.ph-h');
    if (hd && U.zoom.btn.parentNode !== hd) hd.appendChild(U.zoom.btn);
    if (U.zoom.tip) zoomEl.parentNode.insertBefore(U.zoom.tip, zoomEl.nextSibling);
    if (keep) { zoomEl.scrollLeft = keep[0]; zoomEl.scrollTop = keep[1]; }
    U.zoom.update();
  }

  function place() {
    var pl = U.placing(), gh = pl && ghost(pl), s = U.me();
    if (!gh || !gh.ok) return;
    if (pl.pen) {
      var kind = pl.pen;
      U.act(function () { return H.hatch(s, kind, gh.cells); });
      U.sel = {}; U.jump('lab', '');
      if (root.HatchFx) HatchFx.hatch(kind);
    } else { U.act(function () { return H.placeAt(s, pl.q, gh.cells); }); U.sel.ghost = null; if (!s.place.length) U.flash(''); }
    if (root.HatchFx) HatchFx.ink();
  }
  function moveGhost(dx, dy) { var g = U.sel.ghost; if (!g) return; g.x += dx; g.y += dy; U.renderPark(); }

  U.wirePark = function () {
    var el = $('pn-park');
    el.addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (!t || t.disabled) return;
      var s = U.me(), G = U.G;
      if (!G || G.phase === 'draft') return;
      if (touring()) {
        var route = U.sel.tour = U.sel.tour || ['b0'];
        if (t.id === 'pk-best') { U.sel.tour = H.bestTour(s, 0.5) || ['b0']; U.renderPark(); return; }
        if (t.id === 'pk-clear') { U.sel.tour = ['b0']; U.renderPark(); return; }
        if (t.id === 'pk-walk') { var r = U.sel.tour; U.act(function () { return H.parkTour(G, r); }); U.sel = {}; U.jump('dice'); if (root.HatchFx) HatchFx.tour(); return; }
        var n = t.dataset.exit != null ? 'e' + t.dataset.exit : t.dataset.cell != null ? H.nodeOf(s, +t.dataset.cell) : null;
        if (!n) return;
        var at = route.indexOf(n);
        if (at > 0) route.length = at;   // tap an earlier step: back up to it
        else if (H.tourNext(s, route, n)) route.push(n);
        U.renderPark();
        return;
      }
      var pl = U.placing();
      if (pl) {
        if (t.id === 'pk-turn') { U.sel.ghost.rot = (U.sel.ghost.rot + 1) & 3; U.renderPark(); return; }
        if (t.id === 'pk-flip') { U.sel.ghost.flip = !U.sel.ghost.flip; U.renderPark(); return; }
        if (t.id === 'pk-place') { place(); return; }
        if (t.id === 'pk-skip') {
          if (pl.pen) { U.sel = {}; U.jump('lab', ''); U.go(); return; }
          U.act(function () { return H.skipPlace(s, pl.q); }); U.sel.ghost = null; return;
        }
        if (t.dataset.cell != null) {
          var i = +t.dataset.cell, cells = H.shape(H.shapeOf(pl.what), U.sel.ghost.rot, U.sel.ghost.flip), sz = H.size(cells);
          U.sel.ghost.x = (i % N) - Math.floor((sz.w - 1) / 2); U.sel.ghost.y = Math.floor(i / N) - Math.floor((sz.h - 1) / 2);
          U.renderPark();
        }
        return;
      }
      if (t.id === 'pk-trace') { U.sel.trace = true; U.sel.tour = ['b0']; U.renderPark(); return; }
      if (t.dataset.cell != null && laying()) {
        var c = +t.dataset.cell;
        if (H.canPath(s.g, c)) { U.act(function () { return H.layPath(s, c); }); if (root.HatchFx) HatchFx.ink(); }
        else U.toast('A path goes next to the Gate, a path or a building, and joins at most 2.');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (U.view !== 'v-play' || U.pane !== 1 || !U.placing() || document.querySelector('.overlay.show')) return;
      var k = e.key, m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
      if (m) { e.preventDefault(); moveGhost(m[0], m[1]); }
      else if (k === 'r' || k === 'R') { U.sel.ghost.rot = (U.sel.ghost.rot + 1) & 3; U.renderPark(); }
      else if (k === 'f' || k === 'F') { U.sel.ghost.flip = !U.sel.ghost.flip; U.renderPark(); }
      else if (k === 'Enter') { e.preventDefault(); place(); }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
