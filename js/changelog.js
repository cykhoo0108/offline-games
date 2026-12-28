// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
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
    ] },
    { version: 'v1.250.0', date: '2026-12-29', items: [
      { g: ['app'], h: 'Much smaller updates', t: 'Updates now download only the files that changed, not the whole app again. A small fix costs a few KB instead of about 4 MB.' },
      { g: ['app'], h: 'Faster first visit', t: 'The first visit saves Home and your My games for offline play. Every other game is saved the first time you open it.' },
      { g: ['app'], h: 'All games offline', t: 'Configuration: Make all games work offline saves every game now, with a progress bar and the download size.' }
    ] },
    { version: 'v1.249.0', date: '2026-12-29', items: [
      { g: ['porch'], h: 'Group play: one reads, all answer', t: 'Pip Porch: new Play style. In Group, one reads a card and everyone answers in turn round the table, then the phone moves on. Pairs is the old way.' },
      { g: ['porch'], h: 'Pick your categories', t: 'Pip Porch: every card has a category, like Childhood, Dreams or Culture & Travel. Turn off the ones you do not want. Your pick is kept.' },
      { g: ['porch'], h: '601 cards from all over', t: 'Pip Porch: 415 new cards, over 130 a level in each deck. Food, festivals and stories from many places, and many cards anyone can answer.' },
      { g: ['porch'], h: 'More for grown-ups', t: 'Pip Porch: the Adults deck adds Love & Romance and Intimacy: first kisses, love languages, trust. Kind and never graphic. Never in Family.' }
    ] },
    { version: 'v1.248.0', date: '2026-12-29', items: [
      { g: ['chess'], h: 'New: Chess puzzles', t: 'Chess: pick Puzzles in the New game box. 230 puzzles: Mate in 1, 2, 3, 4-5, and Stop the mate, where you find the one safe move.' },
      { g: ['chess'], h: 'Many kinds of mate', t: 'Chess puzzles: Mate in 1 mixes 14 kinds of mate, from back rank and smothered to promotion and double check. The card names each one.' },
      { g: ['chess'], h: 'Today\u2019s puzzle', t: 'Chess: a daily puzzle, the same on every phone, easy on Monday and hard at the weekend. Solve it each day for a streak.' },
      { g: ['chess'], h: 'See why a move fails', t: 'Chess puzzles: a wrong move gets the computer\u2019s answer, then the board slides back. Hints light the piece. Up to 3 stars a puzzle.' },
      { g: ['chess'], h: 'Back to a game', t: 'Chess puzzles: Back on the list opens the New game box, ready for a friend or the computer. A solved puzzle stamps the Passport.' }
    ] },
    { version: 'v1.247.0', date: '2026-12-29', items: [
      { g: ['app'], h: 'New: Explore games', t: 'Home: tap Explore games, next to All games, or find it in the menu. Pick what you like, and see 4 games you don\u2019t have yet.' },
      { g: ['app'], h: '8 kinds of player', t: 'Explore games: 8 kinds of player, from Roguelike Lover and Number Puzzler to Play Together and Brain Training. Each has its own 15 games.' },
      { g: ['app'], h: 'Add or play straight away', t: 'Explore games: tap Add to put a game on Home and the next one comes in, or tap Play. It keeps the last kind you picked, on this phone only.' }
    ] },
    { version: 'v1.246.1', date: '2026-12-29', items: [
      { g: ['xiangqi'], h: 'More kinds of Mate in 1', t: 'Chinese Chess puzzles: Mate in 1 now mixes chariot, horse, cannon and soldier mates, with fewer near-copies. 11 new puzzles.' },
      { g: ['xiangqi'], h: 'Back from puzzles', t: 'Chinese Chess puzzles: the list now has Back at the top. It takes you to the New game box, ready for Two players or vs computer.' }
    ] },
    { version: 'v1.246.0', date: '2026-12-28', items: [
      { g: ['xiangqi'], h: 'New: Chinese Chess puzzles', t: 'Chinese Chess: pick Puzzles in the New game box. 186 puzzles: Mate in 1, 2, 3, 4-5, and Defend, where you stop their mate.' },
      { g: ['xiangqi'], h: 'Today\u2019s puzzle', t: 'Chinese Chess: a daily puzzle, the same on every phone, easy on Monday and hard at the weekend. Solve it each day for a streak.' },
      { g: ['xiangqi'], h: 'See why a move fails', t: 'Chinese Chess: a wrong move gets the computer\u2019s answer, then the board slides back. Hints, Retry and up to 3 stars a puzzle.' },
      { g: ['xiangqi'], h: 'Puzzles stamp the Passport', t: 'Chinese Chess: a solved puzzle counts as a day of Chinese Chess. New Weekly Tour task: Solve 3 Chinese Chess puzzles.' }
    ] },
    { version: 'v1.245.0', date: '2026-12-28', items: [
      { g: ['piphatchery'], h: 'New game: Pip Hatchery', t: 'Pip Hatchery: a new dice game in Quick play. Draft 2 dice a round, hatch round beasts from eggs and build a park for them. Three seasons.' },
      { g: ['piphatchery'], h: 'Jobs, pens and paths', t: 'Pip Hatchery: each die you take also does a job: Hatch, Forage, Stash, Craft or Echo. Place pens and huts on your map, then lay paths from the Gate.' },
      { g: ['piphatchery'], h: 'Park day tours', t: 'Pip Hatchery: at the end of each season, trace a tour from the Gate. New buildings cheer. Too much danger and a beast gets out.' },
      { g: ['piphatchery'], h: 'Solo, friends or a table', t: 'Pip Hatchery: beat Pip alone, pass one phone round 2 to 4 keepers, or let one Host phone show the dice while everyone plays on their own phone.' },
      { g: ['piphatchery'], h: 'Five swipe panels', t: 'Pip Hatchery: swipe or tap Dice, Park, Lab, Crew and Score. The first solo game is a starter park. Today\u2019s park is the same for everyone.' }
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
