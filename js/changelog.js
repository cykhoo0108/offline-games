// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.263.0', date: '2026-12-29', items: [
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden', 'letters'], h: 'New: Simulate your tries', t: 'Sudoku and 5 maths games: tap Simulate by the timer to copy your board. Try any digit free: no mistakes, nothing checked.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden', 'letters'], h: 'Reset or Submit', t: 'Reset the clone puts your board back. Submit to board puts your tries on it, judged as if typed now. One Undo takes it back.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers'], h: 'One tap fills notes', t: 'In Simulate, More > Fill notes notes every digit each empty square can still take: row, column and, in Sudoku, box.' },
      { g: ['app'], h: 'Not a hint', t: 'Simulate and Fill notes are not hints. A win after them gets the same stars, stamps, Pennies, best times and streaks.' }
    ] },
    { version: 'v1.262.1', date: '2026-12-29', items: [
      { g: ['chess', 'gomoku', 'bugpath', 'seabattle'], np: 1, h: 'Steadier tests', t: 'Chess, Gomoku, Bug Path and Sea Battle: steadier tests for the iPad side panel and the Bug Path world cards. No change to play.' }
    ] },
    { version: 'v1.262.0', date: '2026-12-29', items: [
      { g: ['sudoku', 'chess'], np: 1, h: 'Big boards on an iPad', t: 'Sudoku, Chess and 28 more games: on an iPad held sideways the board fills the screen height, with the keys and buttons in a panel beside it. No more small board in a thin strip.' },
      { g: ['codewords', 'word', 'wordhunt'], np: 1, h: 'Keys beside the grid', t: 'Codewords, Word, Word Hunt and the maths games: on an iPad held sideways the letter or number keys sit next to the grid, so nothing needs a scroll.' }
    ] },
    { version: 'v1.261.0', date: '2026-12-29', items: [
      { g: ['pipparade'], h: 'New: Pip Parade garlands', t: 'Pip Parade: pick a garland under Keepsakes. Paper Bunting, Fairy Lights or Paper Stars hang over every fight. Win fights to open them. Looks only.' },
      { g: ['pipfarm'], h: 'New: Pip Farm fields', t: 'Pip Farm: pick a field at the bottom. Orchard, Paddy Field and Seaside open as you replant. Looks only.' },
      { g: ['pipswap'], h: 'New: Pip Swap button sets', t: 'Pip Swap: pick Wood Toggles, Seashell or Sweet Shop buttons under the map. Same colours and shapes, a new shine. Looks only.' },
      { g: ['bugpath'], h: 'New: Bug Path tower boxes', t: 'Bug Path: pick a tower box on Home: Picnic Cloth, Paper Crane or Pale Stone. Win worlds to open them. Looks only.' },
      { g: ['pipparade', 'pipfarm', 'pipswap', 'bugpath', 'app'], h: 'Festival prizes in 4 more games', t: 'Kite Week gives a Kite String garland, New Year a Mandarin Grove field, Rain Week Raindrop buttons, Snow Week a Frost tower box. Did Snow Week 2026? Claim your Frost box now.' }
    ] },
    { version: 'v1.260.0', date: '2026-12-29', items: [
      { g: ['dice'], h: 'Dice tumble in 3D', t: 'Pip Climb: rolled dice now fall and tumble in 3D, then land on their number. Tap to skip it. Speed Off or reduced motion shows the numbers at once.' },
      { g: ['app'], h: 'Pennies spill', t: 'A win that pays Pip Pennies spills the coins, and they fly into a Penny counter that counts up. Reduced motion shows the count only.' }
    ] },
    { version: 'v1.259.0', date: '2026-12-29', items: [
      { g: ['app'], h: '12 games on Home', t: 'Home now holds your 12 main games. A new player starts with 12 good picks. Pin and Unpin in More games to choose your own, and Edit to set the order.' },
      { g: ['app'], h: 'One More games button', t: 'Every other game is under More games. If you had more than 12, the first 12 stay on Home and the rest wait at the top of More games, in Your other games.' },
      { g: ['app'], h: 'Cards spring in', t: 'Home cards ripple in with a small bounce when you open the app. Off with Effects or the phone’s reduce motion setting.' }
    ] },
    { version: 'v1.258.0', date: '2026-12-29', items: [
      { g: ['gomoku'], h: 'Fairer Renju rules', t: 'Gomoku: new Renju rules in New game, for a fairer game. Black may not make two open threes, two fours or six in a row. A small cross marks those points; tap one to see why. Free stays the default.' }
    ] },
    { version: 'v1.257.0', date: '2026-12-29', items: [
      { g: ['app'], h: 'One win card', t: 'Win a game and one card shows all you got: the stamp, Pip Pennies, a sticker or a look. It says when your Pennies can build in Pip Town. Now in every game.' },
      { g: ['app'], h: 'Stamps in one tap', t: 'Tap the coin on Home: your stamp book opens first. Passport and Pip Town share one bar: Stamps, Collection, Links, History, Town.' },
      { g: ['app'], h: 'New: History', t: 'Passport, History: when you got each stamp, Town building, sticker, link and best time, newest first. Pick a game to see only its own. Things from before have their own group.' },
      { g: ['app'], np: 1, h: 'Passport in dark mode', t: 'The Passport and History look right in dark mode too.' }
    ] },
    { version: 'v1.256.0', date: '2026-12-29', items: [
      { g: ['seabattle'], h: 'Play Sea Battle vs the computer', t: 'Sea Battle: on New game, pick Play against: The computer. You place your ships, it hides its own, and you fire first. No phone to pass.' },
      { g: ['seabattle'], h: '3 computer levels', t: 'Sea Battle: Easy shoots at random, Fair hunts after a hit, Sharp thinks ahead. Each one still makes mistakes, like a person.' },
      { g: ['seabattle'], h: 'Wins per level', t: 'Sea Battle: Stats count your games and wins vs Easy, Fair and Sharp. Two-player games work as before.' }
    ] },
    { version: 'v1.255.1', date: '2026-12-29', items: [
      { g: ['pipswap'], np: 1, h: 'Fairer levels 7 and 81', t: 'Pip Swap: level 7 (Spool it) now also asks for a small felt patch, and level 81 (First thread) has 3 lint on the thread, not 2. Both fit their worlds better.' },
      { g: ['piprails'], np: 1, h: 'Fairer Night quests', t: 'Pip Rails: some Night map quests ask a new number, so each is about as hard on Night as on Day. The list shows the Night number when you pick Night.' }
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
