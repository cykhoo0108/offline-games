// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.281.0', date: '2026-12-30', items: [
      { g: ['tiptoe'], h: 'Undo one bad step', t: 'Mine Sweep: stepped on a hazard by mistake? Tap Undo that step, once a board. That win sets no best time. Hidden cells are easier to see in dark mode.' },
      { g: ['dotlanes', 'tackwheel'], h: 'Brighter lanes, safer taps', t: 'Dot Lanes: lanes and dots are lighter in dark mode. Tack Wheel: only a tap on the board fires, so scrolling never throws a tack.' },
      { g: ['word'], h: 'Learn what it means', t: 'Word: the result box says what the word means. Keys are easier to hit, gaps included.' },
      { g: ['letters', 'nonogram'], h: 'Fairer checks and hints', t: 'Letter Sums: after a wrong Check, Show where marks the column with a wrong letter, for one hint. Nonogram: Check says how many squares are wrong, not which.' }
    ] },
    { version: 'v1.280.0', date: '2026-12-30', items: [
      { g: ['spotdiff'], h: '8 new places to look', t: 'Spot the Difference: 8 new themes. Ink Sketch: Bedroom, Classroom, Farm and Space Station. Halftone Line: Train Station, Campsite, Snowy Street and Aquarium.' },
      { g: ['spotdiff'], np: 1, h: 'Same old pictures', t: 'Spot the Difference: old codes open the same pictures as before. From 1 January the Daily can pick any of the 16 themes.' }
    ] },
    { version: 'v1.279.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Tap while ants walk', t: 'Pip Picnic: tap a tile any time. It takes its slot at once, and its ants join the ones already walking.' },
      { g: ['pippicnic'], h: 'Retry, no Undo', t: 'Pip Picnic: Undo is gone. Stuck? Tap Retry to start the level again.' }
    ] },
    { version: 'v1.278.0', date: '2026-12-30', items: [
      { g: ['porch'], h: 'New: Faith / Christianity', t: 'Pip Porch: a new category for Christians to share prayer, church life, Bible stories, Christmas and Easter. It starts off: tap it in Categories to add it.' }
    ] },
    { version: 'v1.277.0', date: '2026-12-30', items: [
      { g: ['pipdelve'], h: 'Daily you can win', t: 'Pip Delve: the Daily is now on Easy rules, and every Daily deal can be won. Want the real rules? Tap Hard Daily in More: its own deal, also one you can win.' },
      { g: ['pipdelve'], np: 1, h: 'Daily in Stats', t: 'Pip Delve: Stats keep your best Daily and Hard Daily scores apart from Easy and Normal.' }
    ] },
    { version: 'v1.276.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Picnic: tiles and slots', t: 'Pip Picnic plays a new way. Tap the front tile of a column to put it in an active slot. Its ants eat that many blocks of their colour.' },
      { g: ['pippicnic'], h: 'Ants wait, then go', t: 'Pip Picnic: a tile whose blocks are walled in waits in its slot. Its ants start the moment another colour opens a way. If every slot waits, you are stuck: tap Retry.' },
      { g: ['pippicnic'], h: '8 picnics to clear', t: 'Pip Picnic: 8 levels, with a new Melon, Donut and Basket. Pictures you cleared stay cleared.' }
    ] },
    { version: 'v1.275.2', date: '2026-12-30', items: [
      { g: ['bugpath'], np: 1, h: 'First tap lands', t: 'Bug Path with Reduce motion on: the board takes its new size at once when a stage starts, so the first tap picks the right square.' }
    ] },
    { version: 'v1.275.1', date: '2026-12-30', items: [
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden'], h: 'Zoom tip under the board', t: 'Sudoku and 4 maths games: the Small squares? tip now sits under the board, only when the keys still fit. It never covers a square.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden'], np: 1, h: 'Zoom keeps up', t: 'Zoomed boards: when a quick slide stops short, the board still brings the chosen square fully into view.' },
      { g: ['pipdelve', 'mancala'], h: 'Exit always works', t: 'Pip Delve and Mancala: Exit at the top works while the first Easy or Normal and Who plays? boxes are open.' }
    ] },
    { version: 'v1.275.0', date: '2026-12-30', items: [
      { g: ['sudoku'], np: 1, h: 'Sudoku Zoom on phones', t: 'Sudoku: on a small phone, tap Zoom by the timer for big squares. Drag the board to move round it. The number keys stay put.' },
      { g: ['calcudoku', 'futoshiki', 'skyscrapers'], np: 1, h: 'Zoom for big grids', t: 'CalcuDoku, Futoshiki and Skyscrapers: 6 \u00d7 6 and 7 \u00d7 7 boards get Zoom on small phones. The square you pick stays in view, by tap or arrow keys.' },
      { g: ['hidden'], np: 1, h: 'Hidden Sums worksheet Zoom', t: 'Hidden Sums: Zoom makes the answer boxes big on a small phone. Drag the sheet to move round it.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden'], np: 1, h: 'Zoom while you Simulate', t: 'Sudoku, CalcuDoku, Futoshiki, Skyscrapers and Hidden Sums: Zoom stays on while you Simulate, and Fill notes works zoomed. When squares are very small, a tip offers Zoom once.' }
    ] },
    { version: 'v1.274.0', date: '2026-12-30', items: [
      { g: ['codewords', 'word'], np: 1, h: 'Kid-safe word lists', t: 'Codewords and Word: puzzles with words like ABUSE, GUN or VODKA are no longer dealt or picked as the daily. Word still takes them as guesses. Past dailies and streaks are kept.' },
      { g: ['codewords'], np: 1, h: 'Clearer Easy clues', t: 'Codewords: over 200 Easy clues are rewritten in plain words, like BOOKS: Sets of bound pages to read. The win line says \u201can Easy\u201d.' },
      { g: ['letters'], h: 'Letter Sums: How to play', t: 'Letter Sums: How to play, with SEND + MORE = MONEY worked out. It has the rules too: the same letter is the same digit, and the first letter can\u2019t be 0.' },
      { g: ['barmodels'], np: 1, h: 'Bar Models by keyboard', t: 'Bar Models: build the whole model with the keyboard. Tab to a part, then press Enter. P6 hints read better: \u2018Adults are 1 of 4 equal parts (25%).\u2019' },
      { g: ['fractions'], np: 1, h: 'Striped ratio bars', t: 'Fraction Pieces: in the P6 ratio bar the red bits are striped and named, so you can tell the groups apart without colour.' }
    ] }
  ];
  // 'v1.10.0' > 'v1.9.0': compare the numbers, not the text.
  function cmp(a, b) {
    var x = String(a).replace(/^v/, '').split('.').map(Number), y = String(b).replace(/^v/, '').split('.').map(Number);
    for (var i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  }
  var Changelog = { list: C, current: C[0].version, cmp: cmp };
  if (typeof module !== 'undefined' && module.exports) module.exports = Changelog;
  else root.Changelog = Changelog;
})(typeof window !== 'undefined' ? window : globalThis);
