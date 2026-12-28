// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.235.0', date: '2026-12-28', items: [
      { g: ['piprows'], h: 'New game: Pip Rows', t: 'Pip Rows: a new dice game in Quick play. Roll 6 dice and cross numbers in 4 rows, left to right only. Skip too many and you lose points.' },
      { g: ['piprows'], h: 'Bots or friends', t: 'Pip Rows: play 1 to 3 Pip bots (Easy, Fair or Sharp), or pass one phone round 2 to 5 people. Tap a row to cross its lit box.' },
      { g: ['piprows'], h: 'Daily and dice codes', t: 'Pip Rows: a Daily for everyone, and codes like R-40718: same code, same dice. Undo your last mark before you pass. Light and dark.' }
    ] },
    { version: 'v1.234.0', date: '2026-12-28', items: [
      { g: ['pipswap'], h: 'New: Calm Swap', t: 'Pip Swap: new Calm Swap. Play a level you won again with no move limit. No stars and no loss. Beat a World 2 boss to open it.' },
      { g: ['dice'], h: 'New: the Echo Tower', t: 'Pip Climb: new Echo Tower. 5 fights, the same on every phone all week, with no hero tree. Your best of the week stays. Win a run at Level 2 to open it.' },
      { g: ['piprails'], h: 'New: Long Trip', t: 'Pip Rails: new Long Trip in Solo. Play a world\u2019s Day map, then its Night map with the same pencil, for one score. Get 4 quests on 2 worlds to open it.' },
      { g: ['app'], h: '3 more gated modes', t: 'Pip Passport: the Collection lists the 3 new modes under Gated modes. Your old wins and quests count.' }
    ] },
    { version: 'v1.233.0', date: '2026-12-28', items: [
      { g: ['chess'], h: 'Win to open Shuffled start', t: 'Chess: Shuffled start is now a mode you open. Win 5 games vs the computer, or claim it in the Pip Passport Collection.' },
      { g: ['sudoku', 'futoshiki'], h: 'New: Sudoku Cross', t: 'Sudoku: new Cross mode. Both long diagonals hold 1 to 9 too. Win 5 Expert or harder puzzles to open it, or win a 7 x 7 Futoshiki.' },
      { g: ['nonogram'], h: 'New: the Pip pack', t: 'Nonogram: new Pip pack, 10 pictures of Pip game heroes. Solve 30 puzzles to open it, or get 10 Passport stamps.' },
      { g: ['app'], h: 'Modes in the Collection', t: 'Pip Passport: the Collection lists these under Modes. Your old wins count.' }
    ] },
    { version: 'v1.232.0', date: '2026-12-28', items: [
      { g: ['klondike', 'spider', 'golf', 'eights', 'gin', 'pipflip'], h: 'New: card backs', t: 'Klondike, Spider, Golf, Crazy Eights, Gin Rummy and Pip Flip: new card backs under the table, like Star, Leaf and Lantern. One back for all card games. Win card games to open them.' },
      { g: ['suitsort'], h: 'The Card Sharp set', t: 'FreeCell: 5 wins open the Lantern back. All 7 backs give the Gold back, the Card Table frame and the title Card Sharp.' },
      { g: ['word', 'tiptoe', 'sudoku'], h: 'Wood tiles, acorns, graph paper', t: 'Word: Wood tiles. Minesweeper: acorns and leaf flags. Sudoku: Graph paper. Win games to open each look, or try it once today.' },
      { g: ['app'], h: 'New: frames for your Pip', t: 'Pip Passport: new frames for your Pip, like KL Sentral and Globe. Wear one in the Collection. It shows in Pip Town and at the table. Looks only.' }
    ] },
    { version: 'v1.231.0', date: '2026-12-28', items: [
      { g: ['dice'], h: 'New: Pip Climb Mastery', t: 'Pip Climb: new Mastery. Win L3 with a weapon to get its pennant for your Pip Town. Win L3+5 or higher with it to get its gold trophy.' },
      { g: ['dice'], h: 'Class banners and the Climb Tower', t: 'Pip Climb: a pennant for every weapon of a class raises its class banner. A gold trophy for all 22 weapons raises the Climb Tower and the title Climb Master.' },
      { g: ['dice'], h: 'A Climb Yard in Pip Town', t: 'Pip Climb: your pieces stand in a new Climb Yard in Pip Town and show in the Collection. Your old L3 wins count. Looks only: they never change a run.' }
    ] },
    { version: 'v1.230.0', date: '2026-12-28', items: [
      { g: ['bugpath', 'pipparade', 'pipswap'], h: 'Hard modes sooner', t: 'Bug Path, Pip Parade and Pip Swap: open a harder mode sooner with Pennies. A challenge at 2 stars, Hard before the boss win, or the boss gate after level 10.' },
      { g: ['xiangqi', 'chess', 'gomoku', 'animalchess', 'mancala'], h: 'Try a look once a day', t: 'Chinese Chess, Chess, Gomoku, Animal Chess and Mancala: try a locked look once a day. It goes on for one game and is not kept.' },
      { g: ['pipflip', 'piprails', 'chess', 'xiangqi', 'gomoku', 'animalchess', 'mancala'], h: 'Your Pip at the table', t: 'Pip Flip, Pip Rails, Chess, Chinese Chess, Gomoku, Animal Chess and Mancala: your Pip sits on your seat. Pip Rails: a locked world shows Played with a friend.' },
      { g: ['nonogram', 'codewords', 'letters', 'calcudoku', 'futoshiki', 'skyscrapers'], h: 'More missed dailies', t: 'Nonogram, Codewords and Letter Sums: play a missed daily from the last 7 days in the Passport. CalcuDoku, Futoshiki and Skyscrapers now show the late win note.' },
      { g: ['chess', 'xiangqi', 'gomoku', 'animalchess', 'mancala', 'sudoku', 'dice', 'pipparade'], h: 'Big wins build for free', t: 'Pip Town: a big win gives that game\u2019s lot a free next stage, 1 a week. A win vs Hard, a top Sudoku, a Pip Climb run at L3 or more, or a Pip Parade Hard boss.' }
    ] },
    { version: 'v1.229.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: your Collection', t: 'Pip Passport: a new Collection tab. Every look and map in one place. A locked one shows its task and how far you are. Tap Claim when it is ready.' },
      { g: ['xiangqi', 'chess', 'gomoku', 'animalchess', 'mancala'], h: 'New board and piece looks', t: 'Chinese Chess, Chess, Gomoku, Animal Chess and Mancala: new looks under the board, like Dry Plain, Lantern, Marble and Bamboo. Win games to open them, or buy them sooner with Pennies.' },
      { g: ['xiangqi', 'piprails'], h: 'Worlds and looks open by play', t: 'Chinese Chess Modern pieces, the Meadow camp board, and the Pip Rails worlds and Night maps now open by play. Your old wins and quests count. Malaysia Day and each default look stay free.' },
      { g: ['piprails'], h: 'Friends see every map', t: 'Pip Rails: Host only opens every world, Day and Night, and a Player phone plays the map the host picks. Only Solo and Host + Play have locks.' },
      { g: ['app'], h: 'New: Festival weeks', t: 'Home: Festival weeks. Each week one group is in the spotlight: its first win of the day in a game pays 2 Pennies. 5 wins that week give its week sticker.' }
    ] },
    { version: 'v1.228.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: Pip Town', t: 'Pip Passport: new Pip Town. Every game you have a stamp for gets a lot. Build it for 30 Pip Pennies, light it up after 5 days you played it, and raise its flag after 12.' },
      { g: ['app'], h: 'Dress up your Pip', t: 'Pip Town: meet your Pip. Dress it in hats, coats and badges. Buy some with Pennies; win others by playing your games on more days. Looks never change a game.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'target'], h: 'Play a missed daily', t: 'Sudoku, CalcuDoku, Futoshiki, Skyscrapers and Target Sums: missed a daily? Play one from the last 7 days for 3 Pennies in the Passport, 1 a day. A win puts a late stick on that day.' },
      { g: ['app'], h: 'Pip Town on Home', t: 'Home: a Pip Town card shows your Pip and your newest buildings. Linked games off pauses building and new looks; your town and your Pip stay.' }
    ] },
    { version: 'v1.227.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: a Weekly Tour', t: 'Pip Passport: new Weekly Tour. 5 tasks a week, the same on every phone. Each task gives 2 Pip Pennies, all 5 give 10 more. Swap one task a week for 4.' },
      { g: ['app'], h: 'Day streak and freezes', t: 'Pip Passport: a new Day streak. Win or finish any game each day. Every 7th day in a row gives 5 Pennies. A streak freeze for 8 Pennies saves a missed day.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers'], h: 'Pip hints for number grids', t: 'Sudoku, CalcuDoku, Futoshiki and Skyscrapers: buy a Pip hint in the Passport for 2 Pennies. It fills one right digit. Not in a daily or a Challenge, and the win counts as helped.' },
      { g: ['app'], t: 'Linked games off pauses the Tour, the streak and Pip hints. Your streak waits for you.' }
    ] },
    { version: 'v1.226.0', date: '2026-12-28', items: [
      { g: ['dice'], h: 'Linked pacts in Pip Climb', t: 'Pip Climb: every class gets a new pact. Each one opens only with a task in another game. The Pacts tab says which.' },
      { g: ['sudoku', 'dice'], h: 'New Sudoku Challenge mode', t: 'Sudoku: new Challenge button. A shuffled Master or Extreme puzzle, Assist off, 2 mistakes at most, first try. Win it to open Marked Deck in Pip Climb.' },
      { g: ['bugpath'], h: 'New Pen Pals tree row', t: 'Bug Path: a new Common row, Pen Pals: Tally, Ruler and Spare Key. Each one opens with a task in another game.' },
      { g: ['piprails'], h: 'Pip Rails quest prizes', t: 'Pip Rails: solo quests now give Pip Pennies, stickers and a Passport frame at 2, 4 and 8 quests in a world.' },
      { g: ['pipswap', 'pipparade', 'bugpath', 'dice', 'pipfarm'], h: 'Pennies for big wins', t: 'Pip Passport: a Linked unlocks list with each task and a Go button. Bosses, new worlds and classes give Pennies once. Pip Farm can trade pips for 2 Pennies a day.' }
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
