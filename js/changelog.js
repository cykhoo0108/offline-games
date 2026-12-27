// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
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
    { version: 'v1.221.1', date: '2026-12-27', items: [
      { g: ['pipswap'], h: 'No more hair on the screen', t: 'Pip Swap: no more thin thread lines that look like a hair on your screen. The thread behind How to play is now short, thick and stitched, and the art there is softer so the words stand out.' },
      { g: ['pipswap'], t: 'Pip Swap: on the world maps the floating thread snips are thick stitched bits, the needle hangs on a thick red thread, and the wood lines in The Tailor’s Bench are softer.' }
    ] },
    { version: 'v1.221.0', date: '2026-12-26', items: [
      { g: ['pipfarm'], h: 'Tend adds +1', t: 'Pip Farm: Tend now adds 1 to a die instead of rolling it. A 4 becomes a 5, and a gold +1 pops up on the die.' },
      { g: ['pipfarm'], t: 'Pip Farm: tend a 5 and it becomes a 6 with a gold lock: it stays a 6 for the first 5 rolls of the next harvest.' },
      { g: ['pipfarm'], h: 'Your farm grows with the shop', t: 'Pip Farm: every shop level now adds something to your farm. Baskets, then a crate and a hand cart for Harvest size, a coat and a second scarecrow, a stone wall, a windmill pump and more.' },
      { g: ['pipfarm'], t: 'Pip Farm: a new thing pops in when you buy it. Your farm shows the things for the levels you already have.' }
    ] },
    { version: 'v1.220.0', date: '2026-12-26', items: [
      { g: ['piprails'], h: 'See the whole map first', t: 'Pip Rails: a new See the whole map button when you pick the world. It opens the real map, big, by Day or by Night. Pinch, drag or tap + and - to look closer. Close it with X or Back.' },
      { g: ['piprails'], h: 'Fairer Night map', t: 'Pip Rails: on the Malaysia Night map, most hibiscus stops sat in the east and most kites in the west. Now each shape is spread out. Banner Realms Night too.' }
    ] },
    { version: 'v1.219.0', date: '2026-12-26', items: [
      { g: ['pipswap'], h: 'Restart, Leave and clear stars', t: 'Pip Swap: a new Menu button above the board. Restart the level for a fresh try, or leave to the world map. A boss restarts on its same board.' },
      { g: ['pipswap'], t: 'Pip Swap: on the world map, a won level has a green tick and a star tag under it. Gold stars are the ones you have; empty ones are still to get.' },
      { g: ['pipswap'], t: 'Pip Swap: each world card shows Easy, Medium and Hard as little bars, like Easy 10/10, Hard 2/5. It also shows Boss 1 and Boss 2, beaten or not. A world with every level won gets a gold crown.' },
      { g: ['pipswap'], t: 'Pip Swap: the end-of-level bonus, where moves left turn into Zips, now takes about 1.5 seconds however many moves you have. Tap to skip it. Your score is the same.' }
    ] },
    { version: 'v1.218.1', date: '2026-12-26', items: [
      { g: ['gomoku', 'chess', 'xiangqi'], h: 'Big boards on tablets', t: 'Gomoku, Chess and Chinese Chess: on an iPad or tablet the board now fills the screen. It grows to the widest size that still leaves the buttons in view, so you never scroll.' },
      { g: ['gomoku'], h: 'New: Hints On or Off', t: 'Gomoku: a new Hints switch, On or Off, in New game and under the ! button. Off hides every threat mark, for you and the other side, against a friend or the computer. Your pick is kept.' }
    ] },
    { version: 'v1.218.0', date: '2026-12-26', items: [
      { g: ['xiangqi'], h: 'Modern board: a meadow camp', t: 'Chinese Chess: the Modern board is now a meadow. Grass, small bushes and a plank bridge over the river. Each palace has two flags in its side\'s colour.' },
      { g: ['xiangqi'], t: 'Chinese Chess: in dark mode the meadow turns to night: dark grass and a dim river.' },
      { g: ['xiangqi'], t: 'Chinese Chess: the river shimmers and the flags wave for a moment when the board opens. All still if you turn motion down.' },
      { g: ['xiangqi'], t: 'Chinese Chess: the scenery stays off the points, so every tap and mark reads as before. Traditional is unchanged.' }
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
