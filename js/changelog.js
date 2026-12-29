// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.253.1', date: '2026-12-29', items: [
      { g: ['tiptoe', 'suitsort'], np: 1, h: 'New names', t: 'Minesweeper is now called Mine Sweep, and FreeCell is now Free Cells. Your saves, wins and best times stay.' },
      { g: ['piprows'], np: 1, h: 'Slim mode switch', t: 'Pip Rows: pick At a table, Vs computer or Pass phone on one slim bar at the top, so Start sits higher.' }
    ] },
    { version: 'v1.253.0', date: '2026-12-29', items: [
      { g: ['app'], h: 'New: sound effects', t: 'Sound effects, made by the app itself with no sound files. Turn them off or set the volume in the menu, Configuration. The iPhone silent switch mutes them.' },
      { g: ['dice', 'bugpath', 'pipswap', 'pipparade', 'sudoku', 'klondike'], h: 'Now with sound', t: 'Pip Climb, Bug Path, Pip Swap, Pip Parade, Sudoku and Klondike have sound: dice, hits, tower shots, combos that ring higher, card flips and a win tune.' }
    ] },
    { version: 'v1.252.0', date: '2026-12-29', items: [
      { g: ['app'], np: 1, h: 'A quick hello', t: 'New here? The app now asks one question, what you like to play, and shows 4 games to start with. Add them to Home or play one. Seen it? Menu › Configuration › Show the welcome again.' }
    ] },
    { version: 'v1.251.6', date: '2026-12-29', items: [
      { g: ['bugpath'], np: 1, h: 'Taps land in a busy wave', t: 'Bug Path: taps on a square, a tower or Upgrade answer faster in a big wave. The screen does far less work while bugs die.' },
      { g: ['bugpath'], np: 1, h: 'Live bug counter switch', t: 'Bug Path: pause, then tap Live bug counter to turn it off. Off, the bugs-left list shows between waves only. It stays as you set it.' }
    ] },
    { version: 'v1.251.5', date: '2026-12-29', items: [
      { g: ['pipdefenders', 'pipparade', 'dice', 'bugpath'], np: 1, h: 'Bigger small buttons', t: 'Pip Defenders library tabs, Pip Parade errand and world buttons, Pip Climb Clear a foe die and Bug Path tower filter chips are full 44 px size now.' }
    ] },
    { version: 'v1.251.4', date: '2026-12-29', items: [
      { g: ['fractions'], np: 1, h: 'Steadier pad test', t: 'Fraction Pieces: the short-phone test now opens a puzzle that uses the number pad, so it checks the pad every time. No change to play.' }
    ] },
    { version: 'v1.251.3', date: '2026-12-29', items: [
      { g: ['app'], np: 1, h: 'Games open sooner', t: 'Games open sooner on a slow phone: each game loads its own files first, then the Passport, stamps and Collection.' },
      { g: ['app'], np: 1, h: 'Safer pages', t: 'Safer pages: every page now blocks any script or picture from outside the app, so a pasted backup code cannot run code.' }
    ] },
    { version: 'v1.251.2', date: '2026-12-29', items: [
      { g: ['codewords', 'nonogram', 'calcudoku', 'futoshiki', 'skyscrapers'], np: 1, h: 'Full-size keys again', t: 'Codewords, Nonogram, Calcudoku, Futoshiki and Skyscrapers: on a short phone the letter keys and the buttons under the board are full 44 px size again, and still fit with no scroll.' },
      { g: ['pipparade'], np: 1, h: 'Full-size Back', t: 'Pip Parade: the Back button on a hero, foe or gear card is full 44 px size.' },
      { g: ['app'], np: 1, h: 'Newest games up front', t: 'Recently updated on Home shows real new things again, like new puzzles and new cards, not small fixes.' }
    ] },
    { version: 'v1.251.1', date: '2026-12-29', items: [
      { g: ['pipatlas', 'piphatchery', 'piprows', 'porch'], np: 1, h: 'No zoom by mistake', t: 'Pip Atlas, Pip Hatchery, Pip Rows and Pip Porch: a pinch or a double tap on the board no longer zooms the page.' },
      { g: ['app'], np: 1, h: 'Full-size top buttons', t: 'On a short phone, Exit and Back at the top keep their full 44 px size again, in every game.' },
      { g: ['pipparade'], np: 1, h: 'Pip Parade fits again', t: 'Pip Parade: with the bigger small text, the Tool and Trinket names, TRICK and the Home buttons fit on screen again.' },
      { g: ['bugpath'], np: 1, h: 'Tower card fits', t: 'Bug Path: on a 320 px phone the tower card fits beside the tower again, off the next-wave list.' }
    ] },
    { version: 'v1.251.0', date: '2026-12-29', items: [
      { g: ['sudoku', 'codewords'], h: 'Fits a small phone', t: 'Sudoku, Codewords and 20 more grid and keypad games: on a small phone the board and its keys now fit on one screen. No more scrolling every move.' },
      { g: ['app'], h: 'One More button', t: 'Under the board: at most 4 buttons. Daily, Enter #, Share, Effects and the rest are in one More sheet, in the same order in every game.' },
      { g: ['app'], h: 'Bigger small text', t: 'No text in the app is under 12 px now. Labels, counts and tags are easier to read.' },
      { g: ['app'], h: 'Keys stay in reach', t: 'Sum and maths games: on a short phone the number pad stays at the bottom while a tall sum scrolls under it.' }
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
