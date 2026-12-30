// Sudoku Ring count (v1.286.0): pure (no DOM, no storage). The Phistomefel ring tally: per digit 1-9, how many sit in
// the 4 corner 2x2 boxes (16 cells) and how many in the ring round the middle box (16 cells). Counts placed digits
// only (givens and the player's own); never solves. Used by the Learn board (sudoku-learn-board.js) and, once lesson
// 28 is learned, by the Ring count strip in play (sudoku-helpers-ui.js). Tests: tests/logic-sudoku-ring.test.js.
(function (root) {
  'use strict';
  var St = root.SudokuSteps || (typeof require === 'function' ? require('./sudoku-steps.js') : null);
  var R = {};
  R.LESSON = 'ring';   // the Learn lesson that opens it (og.sudoku.learn l.ring.t)
  R.KEY = 'og.sudoku.ring';   // the play toggle: '1' on, else off

  // [{ d, a: in corners, b: in ring, openA, openB, hot }] for d = 1..9. hot: the counts differ and a side has open cells.
  R.rows = function (values) {
    var t = St.ringTally(values), openA = 0, openB = 0;
    St.CORNERS.forEach(function (x) { if (!values[x]) openA++; });
    St.RING.forEach(function (x) { if (!values[x]) openB++; });
    return t.map(function (ab, n) {
      return { d: n + 1, a: ab[0], b: ab[1], openA: openA, openB: openB, hot: ab[0] !== ab[1] && (openA + openB) > 0 };
    });
  };
  R.unlocked = function (save) { return !!(save && save.l && save.l[R.LESSON] && save.l[R.LESSON].t); };

  // The strip's inner HTML: a label column (blank by the digit row, then Corners, then Ring) and one column a digit.
  // mark(row) -> true lights that column (class l-tc-on).
  R.html = function (rows, mark) {
    var s = '<span class="l-tl"><b aria-hidden="true">&nbsp;</b><span class="l-tla">Corners</span><br>Ring</span>';
    rows.forEach(function (r) {
      s += '<span class="l-tc' + (mark && mark(r) ? ' l-tc-on' : '') + '"><b>' + r.d + '</b>' + r.a + '<br>' + r.b + '</span>';
    });
    return s;
  };
  R.label = function (rows) {
    return 'Count: ' + rows.map(function (r) { return r.d + ': corners ' + r.a + ', ring ' + r.b; }).join('; ');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.SudokuRing = R;
})(typeof window !== 'undefined' ? window : globalThis);
