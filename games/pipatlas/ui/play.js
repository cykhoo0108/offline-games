// Pip Atlas UI, part 4: the play screen. Pick the land, then the place step: a tap anywhere on the map moves the
// ghost there and a drag slides it; Turn, Flip, Back and Draw it here. Keys: arrows, R, F, Enter, Esc.
(function (root) {
  'use strict';
  var U = root.AtlasUI, A = U.A, Art = U.Art, D = A.D, $ = U.$, I = Art.ICON;
  // The place step: { key (which card and mapper), land, rot, flip, x, y, on }.
  var P = { key: '' };
  U.P = P;
  function keyOf(G) { return G.si + '.' + G.k + '.' + G.turn; }
  function fresh(G, off) {
    if (P.key === keyOf(G)) return;
    P.key = keyOf(G); P.on = false; P.rot = 0; P.flip = false; P.x = 0; P.y = 0;
    P.land = off.lands.length === 1 ? off.lands : null;
  }
  U.resetPlace = function () { P.key = ''; };

  function cells(off) { return A.shape(off.cells, P.rot, P.flip); }
  function ghost(G, off, g) {
    var c = cells(off), idx = A.cellsAt(c, P.x, P.y), h = A.hold(c);
    return { c: c, idx: idx, ok: A.fits(g, c, P.x, P.y), hold: A.idx(P.x + h[0], P.y + h[1]) };
  }
  // The coins this draw would bring: old stones, landmarks closed in, the card's own.
  function gain(G, p, off, gh, g) {
    if (!gh.ok) return 0;
    var h = g.slice(), M = G.maps[p];
    gh.idx.forEach(function (i) { h[i] = P.land; });
    return A.coinParts(h, G.map, M.cc).total - A.coinParts(g, G.map, M.cc).total + (off.coin ? 1 : 0);
  }
  // Start the place step with the ghost on (x, y), or (no point given) on the first spot that fits near the middle.
  function begin(G, off, g, at) {
    if (!P.land) P.land = off.lands[0];
    P.on = true;
    var c = cells(off);
    if (at) { var a = A.anchorAt(c, at.x, at.y); P.x = a.x; P.y = a.y; return; }
    var best = null, bd = Infinity, mid = (A.N - 1) / 2;
    A.spots(g, off.cells).forEach(function (s) {
      if (s.rot !== P.rot || s.flip !== P.flip) return;
      var sz = A.size(s.cells), d = Math.abs(s.x + sz.w / 2 - mid - 0.5) + Math.abs(s.y + sz.h / 2 - mid - 0.5);
      if (d < bd) { bd = d; best = s; }
    });
    var a2 = best ? { x: best.x, y: best.y } : A.anchorAt(c, 5, 5);
    P.x = a2.x; P.y = a2.y;
  }

  U.renderPlay = function () {
    var G = U.G, p = U.p(), off = A.offer(G, p), id = A.card(G), g = A.grid(G, p), c = A.CARD[id];
    fresh(G, off);
    U.show('v-play');
    $('p-status').innerHTML = U.status(G, p);
    $('p-goals').innerHTML = U.goals(G);
    $('b-undo').hidden = !A.canUndo(G);
    $('p-pick').hidden = P.on; $('p-mini').hidden = !P.on; $('p-ctrl').hidden = !P.on;
    var ink = U.lastInk || null; U.lastInk = null;
    var box = $('mapbox');
    box.classList.toggle('placing', !!P.on);
    if (U.zoom && !U.zoom.natural()) requestAnimationFrame(function () { U.zoom.update(); });   // first sight of the map: measure it
    if (!P.on) {
      $('p-card').innerHTML = U.cardHTML(id, 74, off.free);
      var lbl = off.free ? 'No room for ' + c.name + ': draw 1 square, any land' : 'Card ' + (G.k + 1) + ' &middot; pick the land';
      $('p-lands').innerHTML = '<span class="lbl">' + lbl + '</span>' + off.lands.split('').map(function (t) {
        var on = P.land === t, h = U.helps(G, t);
        return '<button class="btn land' + (on ? ' on' : '') + (off.lands.length > 2 ? ' slim' : '') + '" type="button" data-land="' + t + '" aria-pressed="' + on + '">' + Art.chip(t, off.lands.length > 2 ? 22 : 28) + D.LANDS[t].name + (h ? '<small>' + h + '</small>' : '') + '</button>';
      }).join('');
      box.innerHTML = Art.map(g, G.map, { id: 'pmap', ink: ink, label: 'Your map. Tap where the shape goes.' });
      $('p-hint').textContent = P.land ? 'Tap the map where the shape goes.' : 'Pick the land, then tap the map where the shape goes.';
      if (ink && U.fxInk) U.fxInk(ink);
      return;
    }
    var gh = ghost(G, off, g), coin = gain(G, p, off, gh, g), L = D.LANDS[P.land];
    $('p-mini').innerHTML = Art.shape(gh.c, P.land, 30) + '<span><b>' + (off.free ? 'Free square' : c.name) + '</b> &middot; ' + L.name + '</span>' +
      (gh.ok ? '<span class="push fits">' + I.tick + 'Fits' + (coin ? ' &middot; +' + coin + ' <span class="coin"></span>' : '') + '</span>' : '<span class="push nofit">' + I.cross + 'Overlaps</span>');
    box.innerHTML = Art.map(g, G.map, { id: 'pmap', ghost: { idx: gh.idx, t: P.land, ok: gh.ok, hold: gh.hold }, label: 'The shape on the map. ' + (gh.ok ? 'It fits.' : 'It overlaps: move it.') });
    $('p-hint').textContent = gh.ok ? (coin ? 'Drag the shape, or tap a square to move it. +' + coin + ' coin.' : 'Drag the shape, or tap a square to move it.') : 'It overlaps or covers a drawn square. Move it, turn it or flip it.';
    $('b-draw').disabled = !gh.ok;
    $('b-turn').hidden = $('b-flip').hidden = off.cells.length < 2;
    if (U.zoom && U.zoom.on()) $('p-hint').textContent = gh.ok ? 'Tap a square to move the shape. Drag to look round the map.' : 'It overlaps or covers a drawn square. Tap to move it, turn it or flip it.';
  };

  function draw() {
    var G = U.G, p = U.p(), off = A.offer(G, p), g = A.grid(G, p);
    if (!P.on) return;
    var gh = ghost(G, off, g);
    if (!gh.ok) { U.toast('It does not fit there'); return; }
    var before = U.coins(G, p);
    if (!A.draw(G, p, { cells: gh.c, x: P.x, y: P.y, land: P.land })) return;
    var got = U.coins(G, p) - before;
    U.lastInk = gh.idx; U.lastCoin = got > 0 ? got : 0;
    U.say('Drawn. ' + (got ? got + ' coin' + (got > 1 ? 's' : '') + '.' : ''));
    U.resetPlace();
    U.go();
  }
  U.undoDraw = function () {
    if (!U.G || !A.undo(U.G)) return;
    U.resetPlace(); U.go(); U.toast('Took back the last draw');
  };
  function move(dx, dy) {
    var G = U.G, off = A.offer(G, U.p()), s = A.size(cells(off));
    P.x = Math.max(0, Math.min(A.N - s.w, P.x + dx)); P.y = Math.max(0, Math.min(A.N - s.h, P.y + dy));
  }
  function turnOrFlip(kind) {
    var G = U.G, off = A.offer(G, U.p()), c = cells(off), h = A.hold(c), hx = P.x + h[0], hy = P.y + h[1];
    if (kind === 'turn') P.rot = (P.rot + 1) & 3; else { P.flip = !P.flip; }
    var a = A.anchorAt(cells(off), hx, hy); P.x = a.x; P.y = a.y;
    U.renderPlay();
    if (U.fxSpin) U.fxSpin();
  }

  U.wirePlay = function () {
    var box = $('mapbox'), down = false, last = '';
    function at(e) { var svg = box.querySelector('svg'); return svg ? Art.cellAt(svg, e.clientX, e.clientY) : null; }
    function moveTo(cell) {
      var G = U.G; if (!G || G.phase !== 'card' || !cell) return;
      var off = A.offer(G, U.p()), g = A.grid(G, U.p()), k = cell.x + ',' + cell.y;
      if (!P.on) { begin(G, off, g, cell); last = k; U.renderPlay(); return; }
      if (k === last) return;
      last = k;
      var a = A.anchorAt(cells(off), cell.x, cell.y); P.x = a.x; P.y = a.y;
      U.renderPlay();
    }
    // A touch waits for its first move or its lift before it acts (pend), so a second finger (a pinch,
    // js/grid-zoom.js) acts on nothing. Zoomed (review ATLAS-2) a finger drag pans the map, so a touch places by a tap:
    // the shape moves on the lift, if the finger did not move and no second finger came. A mouse acts at once.
    var tap = null, pend = null, fingers = 0;
    function zoomed() { return !!(U.zoom && U.zoom.on()); }
    box.addEventListener('pointerdown', function (e) {
      if (!U.G || U.view !== 'v-play') return;
      var touch = e.pointerType === 'touch';
      if (touch) fingers = e.isPrimary ? 1 : fingers + 1;   // a primary pointer starts a new touch
      if (fingers > 1) { down = false; tap = pend = null; return; }   // a pinch: not a placement
      if (touch && zoomed()) { tap = { x: e.clientX, y: e.clientY, id: e.pointerId }; return; }
      down = true; last = '';
      try { box.setPointerCapture(e.pointerId); } catch (x) { /* old browsers */ }
      if (touch) pend = at(e); else moveTo(at(e));
      e.preventDefault();
    });
    box.addEventListener('pointermove', function (e) {
      if (tap && tap.id === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) tap = null;
      if (!down) return;
      if (pend) { var c = pend; pend = null; moveTo(c); }
      if (P.on) moveTo(at(e));
    });
    function up(e) {
      if (e.pointerType === 'touch') fingers = Math.max(0, fingers - 1);
      var t = tap, c = pend; tap = pend = null;
      down = false;
      if (e.type !== 'pointerup' || (U.zoom && U.zoom.pinched())) return;
      if (c) moveTo(c);
      else if (t && t.id === e.pointerId) { last = ''; moveTo(at(e)); }
    }
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('keydown', function (e) {
      var G = U.G; if (!G || U.view !== 'v-play' || G.phase !== 'card') return;
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      var off = A.offer(G, U.p()), g = A.grid(G, U.p());
      if (d) { e.preventDefault(); if (!P.on) begin(G, off, g); else move(d[0], d[1]); U.renderPlay(); box.focus(); return; }
      if (!P.on) { if (e.key === 'Enter') { e.preventDefault(); begin(G, off, g); U.renderPlay(); box.focus(); } return; }
      if (e.key === 'r' || e.key === 'R') { e.preventDefault(); turnOrFlip('turn'); box.focus(); }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); turnOrFlip('flip'); box.focus(); }
      else if (e.key === 'Enter') { e.preventDefault(); draw(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); P.on = false; U.renderPlay(); box.focus(); }
    });
    $('p-lands').addEventListener('click', function (e) {
      var b = e.target.closest('[data-land]'); if (!b) return;
      var t = b.getAttribute('data-land');
      if (P.land === t) { var G = U.G; begin(G, A.offer(G, U.p()), A.grid(G, U.p())); } else P.land = t;
      U.renderPlay();
    });
    $('b-turn').innerHTML = I.rotate + 'Turn'; $('b-flip').innerHTML = I.flip + 'Flip'; $('b-back').innerHTML = I.undo + 'Back';
    $('b-turn').addEventListener('click', function () { turnOrFlip('turn'); });
    $('b-flip').addEventListener('click', function () { turnOrFlip('flip'); });
    $('b-back').addEventListener('click', function () { P.on = false; U.renderPlay(); });
    $('b-draw').addEventListener('click', draw);
    $('b-undo').addEventListener('click', U.undoDraw);
    box.tabIndex = 0;
    box.setAttribute('aria-label', 'Map. Arrows move the shape, R turns, F flips, Enter draws, Esc goes back.');
  };
})(typeof window !== 'undefined' ? window : globalThis);
