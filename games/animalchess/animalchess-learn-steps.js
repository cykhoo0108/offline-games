// Animal Chess "Learn to play": the fixed position, the steps and their checks. Pure logic (no DOM),
// loaded by the page and by tests/logic-animalchess-learn.test.js. The bubble and ring are animalchess-learn.js.
// Squares are 0-62, row 0 = rank 9 (Blue's side), as in animalchess.js.
(function (root) {
  'use strict';
  // Red (you, at the bottom): Rat g4, Dog d7, Lion c3, Cat b1. Blue: Elephant g9, Cat d8, Tiger c2. Red to move.
  var FEN = '6e/3c3/3D3/7/7/6R/2L4/2t4/1C5 r';
  // A step is one bubble with one thing to do.
  //   next: info only, a Next button.  pick: tap the animal on that square.  move: [from, to].
  //   ring: the square to show for a next step (a move step rings its animal, then the square to go to).
  //   reply: Blue's set answer after this step's move.
  var STEPS = [
    { say: 'You are Red, at the bottom. Walk an animal into the blue den to win.', ring: 3, next: true },
    { say: 'Blue goes first in a real game. Here it is your turn. Tap your Rat.', pick: 41 },
    { say: 'Only Rats can swim. Tap the water next to it.', move: [41, 40], reply: [6, 13] },
    { say: 'Big animals take smaller ones. Your Dog is 3. The Cat is 2. Take the Cat!', move: [17, 10], reply: [13, 6] },
    { say: 'Lions and Tigers can jump over water. Tap your Lion, then jump.', move: [44, 16], reply: [51, 58] },
    { say: 'Their Tiger is on your trap. In a trap it is weak. Take it with your Cat!', move: [57, 58], reply: [6, 13] },
    { say: 'Your Dog is next to the den. Step in to win!', move: [10, 3] }
  ];
  var END = { title: 'You\u2019re ready!', say: 'Now play a real game. Blue goes first.' };

  // The square the ring shows now: a move step rings its animal until it is picked, then where it goes.
  function ring(step, sel) {
    if (!step) return -1;
    if (step.next) return step.ring;
    if (step.pick != null) return step.pick;
    return sel === step.move[0] ? step.move[1] : step.move[0];
  }
  // Is this step done? st: the game (animalchess.js), sel: the picked square (-1 for none), n0: moves when it began.
  function done(step, st, sel, n0) {
    if (!step || step.next) return false;
    if (step.pick != null) return sel === step.pick;
    var m = st.moves[st.moves.length - 1];
    return st.moves.length > n0 && !!m && m.f === step.move[0] && m.t === step.move[1];
  }
  // Blue's set answer while the step at index k is the last one played (null when there is none).
  function reply(k) { var s = STEPS[k]; return s && s.reply ? s.reply.slice() : null; }

  var ACLearnSteps = { KEY: 'og.animalchess.learn.v1', FEN: FEN, STEPS: STEPS, END: END, ring: ring, done: done, reply: reply };
  if (typeof module !== 'undefined' && module.exports) module.exports = ACLearnSteps;
  else root.ACLearnSteps = ACLearnSteps;
})(typeof window !== 'undefined' ? window : globalThis);
