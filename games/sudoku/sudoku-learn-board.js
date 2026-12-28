// Sudoku Learn (v1.244.0), part 1 of the Learn screens: the lesson board. Draws a position with its notes and the
// marks a frame or a try asks for (classes l-area, l-pat, l-blk, l-ca, l-cb, l-clr + l-s<d>, l-place, l-tap, l-sel),
// the link lines (an SVG over the board) and the ring tally. Reads no rules it could change.
(function (root) {
  'use strict';
  var St = root.SudokuSteps, LN = root.SudokuLearn;
  var U = root.SudokuLearnUI = root.SudokuLearnUI || {};
  var doc = root.document, $ = function (id) { return doc.getElementById(id); };
  var boardEl = $('l-board'), linksEl = $('l-links'), tallyEl = $('l-tally');
  var cells = [];
  for (var k = 0; k < 81; k++) {
    var b = doc.createElement('button');
    b.type = 'button'; b.dataset.i = k; b.tabIndex = -1; b.setAttribute('role', 'gridcell');
    boardEl.appendChild(b); cells.push(b);
  }
  U.cells = cells;

  function unitCells(u) { return St.UNITS[u] || []; }
  // The marks of a Show frame: every kind up to this frame adds its marks (a frame builds on the one before).
  U.frameMarks = function (P, upto) {
    var mv = P.mv, m = {}, kinds = {};
    P.les.frames.slice(0, upto + 1).forEach(function (f) { kinds[f.k] = 1; });
    var add = function (x, c) { m[x] = (m[x] ? m[x] + ' ' : '') + c; };
    if (kinds.area || kinds.scan) mv.area.forEach(function (u) { unitCells(u).forEach(function (x) { add(x, 'l-area'); }); });
    if (kinds.scan && mv.place) {   // the digit's cells that block the box, and the box cells they block
      var d = mv.place[1], bx = St.BOX[mv.place[0]];
      for (var x = 0; x < 81; x++) {
        if (P.g[x] !== d || St.BOX[x] === bx) continue;
        var hit = St.UNITS[18 + bx].filter(function (y) { return St.ROW[y] === St.ROW[x] || St.COL[y] === St.COL[x]; });
        if (!hit.length) continue;
        add(x, 'l-pat');
        hit.forEach(function (y) { if (!P.g[y]) add(y, 'l-blk'); });
      }
    }
    if (kinds.cells || kinds.links || kinds.note) mv.cells.forEach(function (x) { add(x, 'l-pat'); });
    if (kinds.links && mv.colors) { mv.colors[0].forEach(function (x) { add(x, 'l-ca'); }); mv.colors[1].forEach(function (x) { add(x, 'l-cb'); }); }
    // The ring proof: rows 1, 2, 8, 9 shaded; then columns 3-7 less the middle box; then only the corners and the ring.
    var both = kinds['set:both'] || kinds.tally;
    for (var r = 0; r < 81 && !both; r++) {
      if (kinds['set:rows'] && [0, 1, 7, 8].indexOf(St.ROW[r]) >= 0) add(r, 'l-area');
      if (kinds['set:cols'] && St.COL[r] >= 2 && St.COL[r] <= 6 && St.BOX[r] !== 4) add(r, 'l-area2');
    }
    if (both) { St.CORNERS.forEach(function (x) { add(x, 'l-ca'); }); St.RING.forEach(function (x) { add(x, 'l-cb'); }); }
    if (kinds.clear) mv.clear.forEach(function (e) { add(e[0], U.strike(e[1])); });
    if (kinds.place && mv.place) add(mv.place[0], 'l-place');
    return { marks: m, links: kinds.links ? U.linksOf(mv) : [], tally: !!(kinds.tally || kinds.place) && P.les.trick === 'ring',
      place: kinds.place && mv.place ? mv.place : null, note: kinds.note ? mv.note : null };
  };
  U.strike = function (mask) { var s = 'l-clr'; St.digitsOf(mask).forEach(function (d) { s += ' l-s' + d; }); return s; };
  // Pairs of cells to join with a line.
  U.linksOf = function (mv) {
    var c = mv.cells, out = [], i;
    if (mv.chain) for (i = 0; i + 1 < mv.chain.length; i++) out.push([mv.chain[i], mv.chain[i + 1], mv.trick === 'xyChain' || i % 2 === 0 ? 's' : 'w']);
    else if (mv.trick === 'skyscraper') { out.push([c[0], c[1], 's']); out.push([c[2], c[3], 's']); }
    else if (mv.trick === 'kite') { out.push([c[0], c[1], 's']); out.push([c[2], c[3], 's']); out.push([c[0], c[2], 'w']); }
    else if (mv.trick === 'xyWing' || mv.trick === 'xyzWing') { out.push([c[0], c[1], 's']); out.push([c[0], c[2], 's']); }
    else if (mv.trick === 'wWing') {   // cells: the pair cells P, Q, then the two ends of the line
      var straight = St.SEES[c[0]][c[2]] && St.SEES[c[1]][c[3]];
      out.push([c[2], c[3], 's']); out.push([c[0], straight ? c[2] : c[3], 'w']); out.push([c[1], straight ? c[3] : c[2], 'w']);
    }
    else if (mv.trick === 'emptyRect' && mv.link) out.push([mv.link[0], mv.link[1], 's']);
    else if (mv.colors) { /* coloring: tints carry it */ }
    return out;
  };

  // Draw: P the position, o { marks, links, tally, place, note, sel, tapped: {cell: 1}, notes: Uint16Array (shown), done }
  U.draw = function (P, o) {
    var m = o.marks || {}, notes = o.notes || P.c, shown = P.shown || o.showNotes;
    for (var x = 0; x < 81; x++) {
      var el = cells[x], v = P.g[x], cls = 'cell';
      if (x % 9 % 3 === 2 && x % 9 < 8) cls += ' br';
      if ((x / 9 | 0) % 3 === 2 && x < 72) cls += ' bb';
      if (P.givens[x]) cls += ' given';
      if (m[x]) cls += ' ' + m[x];
      if (o.sel === x) cls += ' l-sel';
      var label = LN.cellName(x) + ', ';
      var pl = o.place && o.place[0] === x ? o.place[1] : 0;
      if (v || pl) {
        el.textContent = v || pl;
        label += (v || pl) + (P.givens[x] ? ' (given)' : pl ? ' (placed)' : '');
      } else {
        var mask = o.note && o.note[0] === x ? o.note[1] : o.typed && o.typed[0] === x ? o.typed[1] : shown ? notes[x] : 0;
        if (mask) {
          var html = '<span class="notes" aria-hidden="true">', ls = [];
          for (var d = 1; d <= 9; d++) {
            var on = mask & (1 << d);
            html += '<span' + (o.digit === d ? ' class="l-dig"' : '') + '>' + (on ? d : '') + '</span>';
            if (on) ls.push(d);
          }
          el.innerHTML = html + '</span>';
          label += 'notes ' + ls.join(' ');
        } else { el.textContent = ''; label += 'empty'; }
      }
      if (/l-clr/.test(m[x] || '')) label += ', notes to clear';
      if (/l-pat/.test(m[x] || '')) label += ', part of the trick';
      el.className = cls;
      el.tabIndex = o.sel === x || (o.sel == null && x === 0) ? 0 : -1;
      el.setAttribute('aria-label', label);
    }
    drawLinks(o.links || []);
    drawTally(P, o.tally);
  };
  function center(x) { return [(x % 9) * 10 + 5, ((x / 9) | 0) * 10 + 5]; }
  function drawLinks(ls) {
    var s = '';
    ls.forEach(function (l) {
      var a = center(l[0]), z = center(l[1]);
      s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + z[0] + '" y2="' + z[1] + '" class="l-ln ' + (l[2] === 'w' ? 'l-weak' : 'l-strong') + '"/>';
    });
    linksEl.innerHTML = s;
  }
  function drawTally(P, on) {
    tallyEl.hidden = !on;
    if (!on) return;
    var t = St.ringTally(P.g), d = on !== 'plain' && P.mv && P.mv.place ? P.mv.place[1] : 0, s = '<span class="l-tl">Corners<br>Ring</span>';
    t.forEach(function (ab, n) { s += '<span class="l-tc' + (n + 1 === d ? ' l-tc-on' : '') + '"><b>' + (n + 1) + '</b>' + ab[0] + '<br>' + ab[1] + '</span>'; });
    tallyEl.innerHTML = s;
    tallyEl.setAttribute('aria-label', 'Count: ' + t.map(function (ab, n) { return (n + 1) + ': corners ' + ab[0] + ', ring ' + ab[1]; }).join('; '));
  }
})(typeof window !== 'undefined' ? window : globalThis);
