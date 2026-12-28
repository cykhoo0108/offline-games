// Sudoku Learn (v1.244.0): lesson logic. Pure (no DOM, no storage): the words of a frame, checking a try, the why
// line for a wrong tap, and the progress save (og.sudoku.learn, read and written by sudoku-learn-ui.js).
// Loaded by the page (window.SudokuLearn) and by tests/logic-sudoku-learn.test.js.
(function (root) {
  'use strict';
  var St = root.SudokuSteps || (typeof require === 'function' ? require('./sudoku-steps.js') : null);
  var TX = root.SudokuLessons || (typeof require === 'function' ? (require('./data/lesson-text.js'), root.SudokuLessons) : null);
  var GR = root.SudokuLessonGrids || (typeof require === 'function' ? (require('./data/lesson-grids.js'), root.SudokuLessonGrids) : null);
  var L = {};
  L.KEY = 'og.sudoku.learn';
  L.LESSONS = TX.lessons;
  L.CHAPTERS = TX.chapters;
  L.BY = {};
  L.LESSONS.forEach(function (x, n) { x.n = n + 1; L.BY[x.id] = x; });
  L.PRACTICE = 3;   // practice positions for a star

  var BOXES = ['top-left', 'top', 'top-right', 'left', 'middle', 'right', 'bottom-left', 'bottom', 'bottom-right'];
  L.unitName = function (u) {
    if (u < 9) return 'row ' + (u + 1);
    if (u < 18) return 'column ' + (u - 8);
    return 'the ' + BOXES[u - 18] + ' box';
  };
  L.cellName = function (x) { return 'row ' + ((x / 9 | 0) + 1) + ', column ' + (x % 9 + 1); };
  function list(ds, word) {
    if (ds.length < 2) return String(ds[0] || '');
    return ds.slice(0, -1).join(', ') + ' ' + (word || 'and') + ' ' + ds[ds.length - 1];
  }
  L.list = list;

  // One lesson position: the board, the notes shown (or fresh candidates when a lesson shows none), the move.
  L.grids = function (id) { return GR[id] || { real: '', pos: [] }; };
  L.position = function (id, i) {
    var les = L.BY[id], p = L.grids(id).pos[i];
    if (!les || !p) return null;
    var g = St.digits(p.b), giv = St.digits(p.g), c = p.n ? St.unpackNotes(p.n) : St.fresh(p.b.split('').map(Number)).c, mv;
    if (les.kind === 'note') {
      var x = p.a.m[0];
      mv = { trick: 'note', digit: 0, cells: [x], area: [], place: null, clear: [], note: p.a.m.slice(), digits: St.digitsOf(p.a.m[1]) };
    } else mv = St.find(les.trick, g, c);
    return { les: les, pos: p, g: g, givens: giv, c: c, mv: mv, shown: !!p.n };
  };

  // The words of a frame or line, filled from the move. A sentence starts with a capital.
  L.words = function (text, mv, les) {
    var a = mv.area || [], ds = mv.digits || [], d = mv.digit || (mv.place ? mv.place[1] : ds[0]) || '';
    var base = mv.base || (a.length && a[0] >= 9 && a[0] < 18 ? 'col' : 'row');
    var v = {
      d: d, digits: list(ds), d1: ds[0], d2: ds[1], unit: a.length ? L.unitName(a[0]) : '', unit2: a.length > 1 ? L.unitName(a[1]) : '',
      lines: base === 'col' ? 'columns' : 'rows', cross: base === 'col' ? 'rows' : 'columns', x: mv.link || '',
      pv: '', ta: mv.tally ? mv.tally[0] : '', tb: mv.tally ? mv.tally[1] : ''
    };
    if (les && les.trick === 'emptyRect') v.unit2 = L.unitName(a[1]);
    if (mv.pivot != null && mv.cand) v.pv = list(St.digitsOf(mv.cand[mv.pivot]), 'or');
    var s = String(text).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
    return s.replace(/(^|[.!?] )([a-z])/g, function (m, p1, ch) { return p1 + ch.toUpperCase(); });
  };
  // The move with the notes it was found on (for {pv}).
  L.ready = function (P) { if (P && P.mv) P.mv.cand = P.c; return P; };

  // The cells a clear asks for.
  L.clearCells = function (mv) { return (mv.clear || []).map(function (e) { return e[0]; }); };
  // A clearing try: tapped cells against the move. { ok, wrong: [...], miss: n }
  L.checkClear = function (mv, tapped) {
    var want = L.clearCells(mv), wrong = tapped.filter(function (x) { return want.indexOf(x) < 0; });
    var miss = want.filter(function (x) { return tapped.indexOf(x) < 0; }).length;
    return { ok: !wrong.length && !miss, wrong: wrong, miss: miss };
  };
  L.checkPlace = function (mv, x, d) { return !!mv.place && mv.place[0] === x && mv.place[1] === d; };
  L.checkNote = function (mv, mask) { return !!mv.note && mv.note[1] === mask; };

  // Why a tap was wrong, in one line.
  L.why = function (P, x, d) {
    var les = P.les, mv = P.mv, w = function (t) { return L.words(t, mv, les); };
    if (P.g[x]) return 'That cell is already filled.';
    if (les.kind === 'place') {
      if (mv.place[0] === x) return 'Right cell, but not ' + d + '. Check its notes.';
      if (d && !(P.c[x] & (1 << d)) && !P.shown) return 'A ' + d + ' is already in its row, column or box.';
      if (d && !(P.c[x] & (1 << d))) return 'That cell has no ' + d + ' note.';
      return 'Not that cell. Look at ' + (mv.area.length ? w('{unit}') : 'the lit cells') + ' again.';
    }
    if (les.kind === 'note') return 'Check the row, the column and the box of the ringed cell again.';
    if (mv.cells.indexOf(x) >= 0 && les.whyIn) return w(les.whyIn);
    var bits = 0;
    (mv.clear || []).forEach(function (e) { bits |= e[1]; });
    if (mv.digit && !(P.c[x] & (1 << mv.digit))) return w('That cell has no {d} note.');
    if (!(P.c[x] & bits)) return 'That cell has none of those notes.';
    return w(les.whyOut || 'That cell keeps its notes.');
  };

  // In-lesson Hint: 1st tap the area, 2nd the trick cells, 3rd plays the move.
  L.HINT = ['area', 'cells', 'play'];

  // ---- progress: { v: 1, l: { id: { t: 1, p: n } }, at: id } ----
  L.clean = function (o) {
    var s = { v: 1, l: {}, at: '' };
    if (!o || typeof o !== 'object') return s;
    var l = o.l && typeof o.l === 'object' ? o.l : {};
    Object.keys(l).forEach(function (id) {
      if (!L.BY[id] || !l[id] || typeof l[id] !== 'object') return;
      var t = l[id].t ? 1 : 0, p = Math.max(0, Math.min(9, +l[id].p || 0));
      if (t || p) s.l[id] = { t: t, p: p };
    });
    if (L.BY[o.at]) s.at = o.at;
    return s;
  };
  L.mark = function (s, id) { var x = s.l[id]; if (!x) return 'none'; return x.t && x.p >= L.PRACTICE ? 'star' : x.t ? 'tick' : 'none'; };
  L.tryDone = function (s, id) { s.l[id] = s.l[id] || { t: 0, p: 0 }; s.l[id].t = 1; return s; };
  L.practiceDone = function (s, id, k) { s.l[id] = s.l[id] || { t: 0, p: 0 }; s.l[id].p = Math.max(s.l[id].p, k); return s; };
  // Next up: the first lesson not done (no tick yet), or the first without a star; '' when every lesson has a star.
  L.nextUp = function (s) {
    var i;
    for (i = 0; i < L.LESSONS.length; i++) if (L.mark(s, L.LESSONS[i].id) === 'none') return L.LESSONS[i].id;
    for (i = 0; i < L.LESSONS.length; i++) if (L.mark(s, L.LESSONS[i].id) !== 'star') return L.LESSONS[i].id;
    return '';
  };
  L.learned = function (s) { var n = 0; L.LESSONS.forEach(function (x) { if (s.l[x.id] && s.l[x.id].t) n++; }); return n; };
  L.chapter = function (s, ch) {
    var ls = L.LESSONS.filter(function (x) { return x.ch === ch; });
    return { n: ls.length, t: ls.filter(function (x) { return s.l[x.id] && s.l[x.id].t; }).length,
      star: ls.filter(function (x) { return L.mark(s, x.id) === 'star'; }).length, ids: ls.map(function (x) { return x.id; }) };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.SudokuLearn = L;
})(typeof window !== 'undefined' ? window : globalThis);
