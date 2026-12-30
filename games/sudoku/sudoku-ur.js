// Sudoku UR finder (v1.286.0): pure (no DOM, no storage). Unique rectangles, type 1, read ONLY from the player's own
// notes: four empty cells on two rows, two columns and two boxes; three hold just the notes a b, the fourth holds a, b
// and more, so the fourth can lose a and b. Never uses solver candidates and never fills a missing note. The same
// test as SudokuSteps' uniqueRect (sudoku-steps.js), but it lists every one so a tap can step to the next.
// Used by sudoku-helpers-ui.js once Learn lesson 'unique-rect' is done. Tests: tests/logic-sudoku-ur.test.js.
(function (root) {
  'use strict';
  var St = root.SudokuSteps || (typeof require === 'function' ? require('./sudoku-steps.js') : null);
  var POP = St.POP;
  var U = {};
  U.LESSON = 'unique-rect';

  // values: 81 digits (0 open), notes: 81 masks (bit 1 << d). -> [{ four: [4 cells], pair: [a, b], mask, odd }]
  U.find = function (values, notes) {
    var out = [];
    for (var r1 = 0; r1 < 9; r1++) for (var r2 = r1 + 1; r2 < 9; r2++) for (var c1 = 0; c1 < 9; c1++) for (var c2 = c1 + 1; c2 < 9; c2++) {
      var sameBand = ((r1 / 3) | 0) === ((r2 / 3) | 0), sameStack = ((c1 / 3) | 0) === ((c2 / 3) | 0);
      if (sameBand === sameStack) continue;   // must span exactly two boxes
      var four = [r1 * 9 + c1, r1 * 9 + c2, r2 * 9 + c1, r2 * 9 + c2];
      if (four.some(function (x) { return values[x] || !notes[x]; })) continue;   // a cell with no notes is never read
      for (var o = 0; o < 4; o++) {
        var rest = four.filter(function (x, n) { return n !== o; }), m = notes[rest[0]];
        if (POP[m] !== 2 || notes[rest[1]] !== m || notes[rest[2]] !== m) continue;
        var odd = four[o];
        if ((notes[odd] & m) !== m || POP[notes[odd]] <= 2) continue;
        out.push({ four: four, pair: St.digitsOf(m), mask: m, odd: odd });
      }
    }
    return out;
  };
  // Empty cells with no notes at all (then the finder may miss one; the player is told to add notes, nothing else).
  U.bare = function (values, notes) { var n = 0; for (var x = 0; x < 81; x++) if (!values[x] && !notes[x]) n++; return n; };
  // Cell classes for the board (the Next trick hint's marks: tr-pat ring, tr-clr + tr-c<d> strike the notes to go).
  U.marks = function (ur) {
    var m = {};
    ur.four.forEach(function (x) { m[x] = 'tr-pat'; });
    m[ur.odd] = 'tr-pat tr-clr' + ur.pair.map(function (d) { return ' tr-c' + d; }).join('');
    return m;
  };
  function cellName(x) { return 'row ' + ((x / 9 | 0) + 1) + ', column ' + (x % 9 + 1); }
  // The line under the board for result k of n (or none found).
  U.say = function (list, k, bare) {
    if (!list.length) return 'No unique rectangle in your notes.' + (bare ? ' Some empty cells have no notes: add notes first.' : '');
    var ur = list[k], ab = ur.pair.join(' and ');
    return 'Unique rectangle on ' + ab + ': ' + cellName(ur.odd) + ' can lose ' + ab + '.' + (list.length > 1 ? ' ' + (k + 1) + ' of ' + list.length + '.' : '');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = U;
  else root.SudokuUR = U;
})(typeof window !== 'undefined' ? window : globalThis);
