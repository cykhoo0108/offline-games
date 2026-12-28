// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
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
    ] },
    { version: 'v1.225.1', date: '2026-12-27', items: [
      { g: ['app'], h: 'Back up your saves', t: 'Back up and restore your saves. On iPhone each home screen icon keeps its own saves, so a new Pip Games icon starts empty.' },
      { g: ['app'], t: 'Moving to a new icon or phone? In the old one open the menu, Configuration, Back up saves, then Share the file or Copy the code. In the new one tap Restore saves.' },
      { g: ['app'], t: 'Restore saves checks the backup and shows what is in it. Replace all keeps a copy of your old saves, so Undo restore puts them back. Nothing is sent anywhere.' }
    ] },
    { version: 'v1.225.0', date: '2026-12-27', items: [
      { g: ['piprails'], h: 'Solo progress on every world', t: 'Pip Rails: each world card now shows your Solo progress: quests done out of 8, your best on the Day and Night maps with its rating, and your Solo games there.' },
      { g: ['piprails'], h: 'A crown for all 8 quests', t: 'Pip Rails: finish all 8 quests on a world and its card gets a gold crown. The Day and Night buttons show your best on that map.' },
      { g: ['piprails'], t: 'Pip Rails: best scores and games on each map count from this version on. Quests you already did still show.' }
    ] },
    { version: 'v1.224.0', date: '2026-12-27', items: [
      { g: ['bugpath'], h: 'World progress at a glance', t: 'Bug Path: see how much of each world is done. Each world card now shows Stages, Swarm and Challenges as small bars, with how many of 5 you have.' },
      { g: ['bugpath'], t: 'Bug Path: a world with every star, every stage won in Swarm and every challenge gold gets a gold crown.' },
      { g: ['bugpath'], t: 'Bug Path: on a world map, each stage you have won has a green tick and its stars under it. Gold stars are won, outlines are still to get.' }
    ] },
    { version: 'v1.223.0', date: '2026-12-27', items: [
      { g: ['app'], h: 'New: Pip Passport', t: 'Linked games: your wins now count across the app. Every first win in a game puts its stamp in your new Pip Passport and gives Pip Pennies.' },
      { g: ['pipswap'], h: 'Maths dailies send Snaps', t: 'Linked games: win any Maths daily and get a Snap for Pip Swap. Win 3 different Maths dailies in a day for a Spool.' },
      { g: ['pipswap'], h: 'Snap and Spool items', t: 'Pip Swap: new Snap and Spool items. Tap one by the goals, then a plain button, and it turns into that special. Not on a boss\'s first try.' },
      { g: ['pipswap'], t: 'Linked games: a coin chip by Search shows your Pennies, and a red badge says when items wait. The Rewards card on Home lets you Claim them, or just open Pip Swap.' },
      { g: ['app'], t: 'Linked games: turn it off in Configuration. You keep what you have, and nothing new comes in.' }
    ] },
    { version: 'v1.222.0', date: '2026-12-27', items: [
      { g: ['piprails'], h: 'Card history on every phone', t: 'Pip Rails: look back at the cards. Every phone now shows this round\'s cards in the order they came. Tap the row to see every round.' },
      { g: ['piprails'], t: 'Pip Rails: on a Host only phone, the cards so far sit big under Flip. The newest is the biggest. Earlier rounds are listed below.' },
      { g: ['piprails'], h: 'Simpang you cannot miss', t: 'Pip Rails: a Simpang is now hard to miss. A dark banner says what to do, and a yellow Y marks each stop of your line you may leave from.' },
      { g: ['piprails'], h: 'Livelier start stops', t: 'Pip Rails: no more dead starts. Every start stop on all 10 maps now has more stops and shapes close by, so your first moves give real choices.' },
      { g: ['piprails'], t: 'Pip Rails: a game saved on a map that changed shows the map was updated note.' }
    ] },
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
