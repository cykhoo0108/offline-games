// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.245.0', date: '2026-12-28', items: [
      { g: ['piphatchery'], h: 'New game: Pip Hatchery', t: 'Pip Hatchery: a new dice game in Quick play. Draft 2 dice a round, hatch round beasts from eggs and build a park for them. Three seasons.' },
      { g: ['piphatchery'], h: 'Jobs, pens and paths', t: 'Pip Hatchery: each die you take also does a job: Hatch, Forage, Stash, Craft or Echo. Place pens and huts on your map, then lay paths from the Gate.' },
      { g: ['piphatchery'], h: 'Park day tours', t: 'Pip Hatchery: at the end of each season, trace a tour from the Gate. New buildings cheer. Too much danger and a beast gets out.' },
      { g: ['piphatchery'], h: 'Solo, friends or a table', t: 'Pip Hatchery: beat Pip alone, pass one phone round 2 to 4 keepers, or let one Host phone show the dice while everyone plays on their own phone.' },
      { g: ['piphatchery'], h: 'Five swipe panels', t: 'Pip Hatchery: swipe or tap Dice, Park, Lab, Crew and Score. The first solo game is a starter park. Today\u2019s park is the same for everyone.' }
    ] },
    { version: 'v1.244.0', date: '2026-12-28', items: [
      { g: ['sudoku'], h: 'New: Learn 27 tricks', t: 'Sudoku: tap Learn to learn 27 solving tricks, one at a time. See each one, try it on a real board, then practise it.' },
      { g: ['sudoku'], h: 'Next trick hint', t: 'Sudoku: the Next trick button names the trick that moves your puzzle on. Tap again to light its cells, again to play it. Free, counts as Assist.' },
      { g: ['sudoku'], h: 'Chalk board paper', t: 'Sudoku: learn 10 tricks for the Chalk board paper. Learn every trick in chapter 4 to open Cross.' }
    ] },
    { version: 'v1.243.1', date: '2026-12-28', items: [
      { g: ['dice'], h: 'Warrior rage vs threats', t: 'Pip Climb: Warrior\u2019s Deep Rage box now also helps with threats on. A foe hit of 5 or more past your block gives 1 more Fury.' }
    ] },
    { version: 'v1.243.0', date: '2026-12-28', items: [
      { g: ['app'], h: 'New: the Link Book', t: 'Pip Passport: a new Links tab. Each game has a page: what other games give it, and what it gives them.' },
      { g: ['app'], h: 'Find the ??? links', t: 'Pip Passport: a link you have not found shows ??? and what it gives. Find it in play and it turns over with a tick.' },
      { g: ['app'], h: 'Show all links', t: 'Configuration: Show all links shows every link, found or not. It is off at first.' }
    ] },
    { version: 'v1.242.0', date: '2026-12-28', items: [
      { g: ['piprows'], h: 'Play at a table', t: 'Pip Rows: everyone plays on their own phone. One phone is the Host and shows the dice. Pick Player, type its code, the table size and your seat.' },
      { g: ['piprows'], h: 'Same code, same dice', t: 'Pip Rows: tap Show the roll when the host rolls. Every phone gets the same dice, no internet. Step 2 opens only on your own roll.' },
      { g: ['piprows'], h: 'Host + Play, lock chips', t: 'Pip Rows: Host + Play shows the dice and your sheet on one phone. Someone locks a row? They say it, and you tap that row\u2019s chip.' }
    ] },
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
