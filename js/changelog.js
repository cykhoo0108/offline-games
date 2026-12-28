// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.241.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: Chinese New Year', t: 'Pip Passport: a new festival, Chinese New Year. It runs 15 days, from New Year day to Chap Goh Mei, first on 6-20 Feb 2027. Win on 5 different days for its sticker and pieces.' },
      { g: ['app'], h: 'A red packet a day', t: 'Pip Passport: during Chinese New Year, your first win each day opens a red packet: +2 Pip Pennies.' },
      { g: ['klondike', 'spider', 'golf', 'eights', 'gin', 'pipflip'], np: 1, h: 'Mandarin back and Lion hat', t: 'Card games: a Mandarin card back. Your Pip gets a Lion hat, and Pip Town hangs red lanterns while the festival runs.' },
      { g: ['app'], h: 'Festival Book: any 4', t: 'Pip Passport: the Festival Book needs pieces from any 4 of the 5 festivals now. A Book that is done stays done.' }
    ] },
    { version: 'v1.240.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'Pick the Home card scene', t: 'Pip Town: pick what the Home card shows. Tap the swap button on the card.' },
      { g: ['app', 'dice'], np: 1, h: 'New scene: Climb Yard', t: 'Pip Town: a new Climb Yard scene for the Home card. A display room with your Pip Climb pennants, banners and gold trophies.' }
    ] },
    { version: 'v1.239.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'Four festivals a year', t: 'Pip Passport: four festivals a year. Kite Week (1-7 Mar), Rain Week (1-7 Jun), Lantern Week (1-7 Sep) and Snow Week (15-21 Dec). Each has its own task and a banner on Home.' },
      { g: ['klondike', 'spider', 'golf', 'eights', 'gin', 'pipflip', 'tiptoe', 'xiangqi', 'gomoku'], np: 1, h: 'Festival looks', t: 'Card games: a Kite card back. Minesweeper: Raindrops. Chinese Chess: a Lantern River board. Gomoku: Snowball stones. Each comes with a festival sticker and a Pip piece.' },
      { g: ['app'], h: 'Missed one? Shop or next year', t: 'Pip Passport: a festival look you missed waits in the shop at double price. Or play its task when it comes back next year.' },
      { g: ['app'], h: 'Festival Book', t: 'Pip Passport: own one piece from each of the 4 festivals for the Festival Book and the title Festival Friend. The 8 week stickers set is now Week Keeper.' }
    ] },
    { version: 'v1.238.0', date: '2026-12-28', items: [
      { g: ['piprails'], h: 'New world: Kite Coast', t: 'Pip Rails: a 6th world, Kite Coast, with Day and Night maps. Two rows carry the wind, a kite at each end. Track along a wind lane scores +2 a square. Open it with 16 solo quests.' },
      { g: ['pipswap'], h: 'World 8: The Attic Trunk', t: 'Pip Swap: a new World 8, The Attic Trunk, with 20 levels and 2 bosses. Trunks open when you match their colour next to them, or with a blast. Beat a World 7 boss to open it.' },
      { g: ['bugpath'], h: 'New: Pantry Raid', t: 'Bug Path: Pantry Raid, a pantry map whose waves never end. Your tree counts and your best wave is kept. No Crumbs or stars. Win all 5 stages of The Roof to open it.' },
      { g: ['spider'], h: 'New: Red & Black', t: 'Spider: new Red & Black mode. A run moves and goes home when its colours take turns, red on black. Win 3 games at 2 or 4 suits to open it.' },
      { g: ['app'], h: 'Open them sooner', t: 'Pip Passport: the Collection lists Kite Coast, the Attic Trunk, Pantry Raid and Red & Black. Pennies open them sooner. Your old wins and quests count.' }
    ] },
    { version: 'v1.237.0', date: '2026-12-28', items: [
      { g: ['porch'], h: 'New: Pip Porch', t: 'Pip Porch: a new game of talk cards. Read a card out, answer it, listen. Three levels: First Look, Open Up and Look Back, plus Wild cards. No scores.' },
      { g: ['porch'], h: 'Pass the phone, face to face, or solo', t: 'Pip Porch: pass the phone for 2 to 8, lay it flat for 2, or keep a Solo journal with one card a day. Your notes stay on this phone.' },
      { g: ['porch'], h: 'Family or Adults, skip any card', t: 'Pip Porch: pick the Family or Adults deck. Soft mode hides the deep cards. Skip any card, no reason needed.' },
      { g: ['porch'], h: 'A stamp, no Pennies', t: 'Pip Porch: your first talk, or 3 journal days, gives its Passport stamp and the Porch Lamp card back. No Pennies here.' }
    ] },
    { version: 'v1.236.0', date: '2026-12-28', items: [
      { g: ['pipatlas'], h: 'New game: Pip Atlas', t: 'Pip Atlas: a new map game in Card games. Each turn a card flips. Draw its shape on your own map, turned or flipped, as woods, farm, water or homes.' },
      { g: ['pipatlas'], h: '4 seasons, 4 goals', t: 'Pip Atlas: each season scores 2 of 4 goal cards. Coins pay every season. Moles dig in, and each empty square next to them costs a star.' },
      { g: ['pipatlas'], h: 'Solo, friends or a table', t: 'Pip Atlas: beat the solo target, pass one phone round 2 to 4 mappers, or let a Host phone flip for the table. The same code deals the same game.' },
      { g: ['pipatlas'], h: 'Two maps and a daily', t: 'Pip Atlas: Green Vale has hills, Misty Isles has lakes. Today\u2019s map is the same for everyone. Tap the map to move the shape, drag it, then Draw it here.' }
    ] },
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
