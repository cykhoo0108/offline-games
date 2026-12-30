// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.277.0', date: '2026-12-30', items: [
      { g: ['pipdelve'], h: 'Daily you can win', t: 'Pip Delve: the Daily is now on Easy rules, and every Daily deal can be won. Want the real rules? Tap Hard Daily in More: its own deal, also one you can win.' },
      { g: ['pipdelve'], np: 1, h: 'Daily in Stats', t: 'Pip Delve: Stats keep your best Daily and Hard Daily scores apart from Easy and Normal.' }
    ] },
    { version: 'v1.276.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Picnic: tiles and slots', t: 'Pip Picnic plays a new way. Tap the front tile of a column to put it in an active slot. Its ants eat that many blocks of their colour.' },
      { g: ['pippicnic'], h: 'Ants wait, then go', t: 'Pip Picnic: a tile whose blocks are walled in waits in its slot. Its ants start the moment another colour opens a way. If every slot waits, you are stuck: Undo or Retry.' },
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
    ] },
    { version: 'v1.273.0', date: '2026-12-30', items: [
      { g: ['bugpath'], np: 1, h: 'Fairer last picks', t: 'Bug Path: Pierce Shot hits its bug 16 (was 12) and the rest of its line 12, so it beats Scope on one bug too. Net Shot hits 8 (was 5): the net costs no damage.' },
      { g: ['bugpath'], np: 1, h: 'Spit keeps pace', t: 'Bug Path: the Flytrap Spit box no longer loses a spit at each meal, so Twin Head spits as often as Quick Gut.' },
      { g: ['bugpath'], np: 1, h: 'Clearer tower cards', t: 'Bug Path: Lamp, Factory and Honey Pot upgrades say \u201csame hit\u201d. The Storm Rod says it jumps only to Wet bugs: build a Rain Barrel, or take Dry Bolt.' }
    ] },
    { version: 'v1.272.0', date: '2026-12-30', items: [
      { g: ['pipdelve'], h: 'Pip Delve: pick Easy', t: 'Pip Delve: your first deal asks Easy or Normal. Easy is for new players: 28 health, and no monster Kings or Aces. Switch any time with Mode at the top.' },
      { g: ['pipdelve'], np: 1, h: 'No minus best score', t: 'Pip Delve: Best score is your best win. Before your first win it says No win yet.' },
      { g: ['pipswirl'], np: 1, h: 'First fight is Calm', t: 'Pip Swirl: a new game starts in Calm, with no clock. Your pick is kept.' },
      { g: ['pipswirl'], np: 1, h: 'Bigger fight taps', t: 'Pip Swirl: Pause, the hero cards, Timer, Calm, Tap, Undo and Go are easier to tap.' }
    ] },
    { version: 'v1.271.0', date: '2026-12-30', items: [
      { g: ['snake'], h: 'A gentle Snake start', t: 'Snake: a 3-2-1 count before the snake moves, and it goes slower until your first apple. New players start on Slow.' },
      { g: ['hive'], h: 'Hints in one tap', t: 'Middle Letter: Hints sits beside Pause, one tap away. The hive\u2019s level, Easy or Classic, shows by its code.' },
      { g: ['mancala', 'gomoku'], h: 'Clearer New game boxes', t: 'Mancala: New asks who plays: 2 players, Computer Easy or Computer Hard. Gomoku: the One tap switch is in New game too.' },
      { g: ['xiangqi'], h: 'Threats in plain words', t: 'Chinese Chess: the turn line says \u20181 piece can be taken\u2019 instead of \u2018! 1 free\u2019.' },
      { g: ['porch', 'pipflip', 'piprows'], h: 'Bigger taps, clearer text', t: 'Pip Porch and Pip Flip buttons are easier to tap, and Pip Flip\u2019s small text is bigger. Pip Rows\u2019 Sun numbers are darker.' }
    ] },
    { version: 'v1.270.0', date: '2026-12-30', items: [
      { g: ['klondike', 'golf', 'spider', 'suitsort'], h: 'Easier card taps', t: 'Klondike and Golf use the full phone width, so each column is an easy tap. Spider and Free Cells on a phone: tap a column, then tap its big card at the bottom.' },
      { g: ['wordhunt'], h: 'The clock waits', t: 'Word Hunt: the clock starts on your first letter, and stops while How to play is open.' },
      { g: ['eights'], h: 'New game in one tap', t: 'Crazy Eights: New game starts in one tap with Quick game. Your choices are under Change rules.' }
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
