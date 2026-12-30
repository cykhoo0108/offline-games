// Hidden Sums: Learn to play, the steps. Pure logic (no DOM), loaded by the page (hidden-learn.js shows it)
// and by tests/logic-hidden-learn.test.js. Two lesson sums: 84 / 4 = 21, then 23 x 3 = 69. Every number but
// the boxes the lesson asks for is printed, so each step is one box and one digit.
(function (root) {
  'use strict';
  var H = root.Hidden || (typeof require === 'function' ? require('./hidden.js') : null);
  var L = {};
  L.KEY = 'og.hidden.learn.v1';   // set once the player has finished or skipped the lesson (or the offer)

  // a: dividend or top number, b: divisor or bottom number; boxes: the keys ('row:col') the player fills.
  var SUMS = {
    D: { a: 84, b: 4, boxes: ['0:2', '2:2', '3:3', '0:3'] },
    M: { a: 23, b: 3, boxes: ['2:2', '2:1'] }
  };
  // A puzzle object like Hidden.fromCode's, with its own clues: every cell but the lesson's boxes.
  L.puzzle = function (mode) {
    var s = SUMS[mode], lay = H.layout(mode, s.a, s.b), clues = {};
    lay.cells.forEach(function (c) { if (s.boxes.indexOf(c.key) < 0) clues[c.key] = c.v; });
    return { mode: mode, level: 1, a: s.a, b: s.b, layout: lay, clues: clues, code: 'Lesson', lesson: true };
  };

  // Each step: say (the bubble), mode (the sum it is on), and either next (read, then Next; ring: cells
  // to ring) or box + v (the box to fill and its digit; the ring is on that digit's key).
  L.STEPS = [
    { mode: 'D', say: 'This sum shares 84 into 4 equal groups.', ring: ['1:0', '1:2', '1:3'], next: true },
    { mode: 'D', say: 'How many 4s fit in 8? Tap 2.', box: '0:2', v: 2 },
    { mode: 'D', say: '2 times 4 is 8. Write it under the 8. Tap 8.', box: '2:2', v: 8 },
    { mode: 'D', say: '8 take away 8 is 0. Bring down the 4. Tap 4.', box: '3:3', v: 4 },
    { mode: 'D', say: 'How many 4s fit in 4? Tap 1.', box: '0:3', v: 1 },
    { mode: 'M', say: 'Now a times sum. 3 times 3 is 9. Tap 9.', box: '2:2', v: 9 },
    { mode: 'M', say: '3 times 2 is 6. Tap 6.', box: '2:1', v: 6 }
  ];
  L.END = { title: 'You\u2019re ready!', say: '84 shared by 4 is 21. 23 times 3 is 69. Now try one on your own.' };

  // 'next' (wait for Next), 'done' (the box is right), 'wrong' (a wrong digit in it) or 'wait'.
  L.check = function (step, grid) {
    if (step.next) return 'next';
    var g = grid[step.box];
    return g === step.v ? 'done' : g == null ? 'wait' : 'wrong';
  };
  L.wrongSay = function (step) { return 'Not quite. This box needs a ' + step.v + '. Tap ' + step.v + '.'; };
  L.count = function (i) { return 'Step ' + (i + 1) + ' of ' + L.STEPS.length; };

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.HiddenLearn = L;
})(typeof window !== 'undefined' ? window : globalThis);
