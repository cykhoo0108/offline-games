// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.291.0', date: '2026-12-30', items: [
      { g: ['app'], h: 'A new look for Pip and Pip Town', t: 'Pip has a soft ink line, shiny button eyes and a small smile; every hat and coat still fits. Pip Town gets bright roofs, thick navy lines and a new sky.' },
      { g: ['app'], h: 'Ready to claim', t: 'Passport Collection: all you can claim sits at the top, each with its own Claim, and the tab number matches it. Open Passport on a You got card works again.' },
      { g: ['app'], h: 'Search finds more', t: 'Home search: type a game you know by another name or a short form, and find ours. Small typos, spaces and dashes are fine.' },
      { g: ['calcudoku', 'futoshiki', 'skyscrapers'], h: 'Show mistakes if you like', t: 'CalcuDoku, Futoshiki and Skyscrapers: on 6 by 6 and up, wrong numbers are not marked unless you turn on Show mistakes in More. Rule breaks always show.' },
      { g: ['spotdiff', 'pipfarm'], np: 1, h: 'Looks in Stats, bolder fields', t: 'Spot the Difference: Stats keeps a best time for each look, and Continue names the look. Pip Farm: Orchard, Paddy, Seaside and Mandarin fields go Bold Pop.' }
    ] },
    { version: 'v1.290.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Smaller trays, bigger tiles', t: 'Pip Picnic: most trays are now 5 by 5, with big tiles. Only levels full of rocks get a taller tray.' },
      { g: ['pippicnic'], h: 'Fewer numbers', t: 'Pip Picnic: tray tiles show just their colour. The tile in a slot still counts its ants down.' },
      { g: ['pippicnic'], np: 1, h: 'Your stars are kept', t: 'Pip Picnic: cleared levels and stars stay. The level you were on starts again on its new tray.' }
    ] },
    { version: 'v1.289.0', date: '2026-12-30', items: [
      { g: ['spotdiff'], h: '5 new picture looks', t: 'Spot the Difference: 5 new looks. Flat, Outlined Cartoon, Bold Pop, Line Interior and Flat with Black. Any theme can be drawn in any look.' },
      { g: ['spotdiff'], h: 'Short puzzles of 8', t: 'Spot the Difference: a puzzle is now one theme in one look, with 8 pictures. 112 puzzles to clear, with stars per picture and a done mark. Each card shows a strip of its theme.' },
      { g: ['spotdiff'], np: 1, h: 'Your progress is kept', t: 'Spot the Difference: pictures you cleared count in their puzzle. Codes still open any picture: park-0123, or park-0123-fl in Flat. From 1 January the Daily can pick any look.' }
    ] },
    { version: 'v1.288.0', date: '2026-12-30', items: [
      { g: ['pipfarm'], h: 'Pip Farm: a bold new look', t: 'Pip Farm has new art. Bright crops, a pink barn, bold outlines. Each crop stage has its own colour, so you see how far it grew. Your farm and save stay the same.' }
    ] },
    { version: 'v1.287.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Picnic: a tray to dig', t: 'Pip Picnic: the tray is one grid now. Tap any open tile: one in the top row, or next to an empty cell that reaches the top. Taking it opens the tiles behind.' },
      { g: ['pippicnic'], h: '24 picnics in 4 Worlds', t: 'Pip Picnic: 16 new pictures, 24 levels in Meadow, Beach, Forest and Night picnic. Clear 4 levels to open the next World, and earn up to 3 stars a level.' },
      { g: ['pippicnic'], h: 'Rocks, ice, locks and more', t: 'Pip Picnic: new tray parts. Rocks, ? tiles, ice, locks with keys, linked pairs, and a blanket that gives you a spare slot.' },
      { g: ['pippicnic'], np: 1, h: 'Clearer picnic colours', t: 'Pip Picnic: one set of 13 colours that are easy to tell apart. No more brown next to light brown. Levels you cleared stay cleared.' }
    ] },
    { version: 'v1.286.0', date: '2026-12-30', items: [
      { g: ['sudoku'], h: 'Ring count, earned in Learn', t: 'Sudoku: finish the Phistomefel ring lesson to open Ring count. Turn it on in More: under the board it counts each digit in the 4 corner boxes and in the ring.' },
      { g: ['sudoku'], h: 'Find a unique rectangle', t: 'Sudoku: finish the Unique rectangle lesson to open UR finder. Find UR lights a rectangle in your own notes and the cell that can lose the pair. You clear the notes.' },
      { g: ['sudoku'], h: 'Ring labels fixed', t: 'Sudoku Learn: in the Phistomefel ring lesson, Corners and Ring now sit beside their own counts.' }
    ] },
    { version: 'v1.285.0', date: '2026-12-30', items: [
      { g: ['mancala', 'xiangqi'], h: 'Medium Mancala, Big pieces', t: 'Mancala: a Medium computer between Easy and Hard. Chinese Chess: Big pieces in View makes the pieces bigger, and Black\u2019s solid dark.' },
      { g: ['fivemoves', 'dice'], h: 'Bigger cards, easier dice', t: 'Five Moves: bigger move pictures; tap the spare or hold a card to see it big. Pip Climb on small phones: a tap just beside a die picks it.' },
      { g: ['piprows'], h: 'Pip Rows: check word', t: 'Pip Rows at a table: the host shows a check word with each roll. Players type it to see the dice, so no phone sees a roll early.' },
      { g: ['pipparade'], h: 'Pip Parade: Calm speed', t: 'Pip Parade: Calm speed, above Start, runs fights at half speed. Blocks, foes and heroes all slow down. Same rewards.' },
      { g: ['pipfarm'], h: 'Pip Farm: pick your chore', t: 'Pip Farm: your first 3 chores let you pick Tend (+1), Water (roll again) or Weed (pay twice).' }
    ] },
    { version: 'v1.284.0', date: '2026-12-30', items: [
      { g: ['porch'], h: 'New Year cards', t: 'Pip Porch: 30 new Dreams cards for the year ahead. Plans, resolutions, a word for the year and small goals for this week.' }
    ] },
    { version: 'v1.283.0', date: '2026-12-30', items: [
      { g: ['piprails', 'piphatchery', 'animalchess', 'gin', 'pipdefenders', 'hidden'], h: 'New: Learn to play', t: 'Pip Rails, Pip Hatchery, Animal Chess, Gin, Pip Defenders and Hidden Sums teach you your first game, one step at a time. Tap Learn to play in How to play to see it again.' },
      { g: ['pipdefenders'], np: 1, h: 'Bigger Pip Defenders text', t: 'Pip Defenders: no text on the board or Home is smaller than 14 px.' }
    ] },
    { version: 'v1.282.0', date: '2026-12-30', items: [
      { g: ['pippicnic'], h: 'Ten times bigger picnics', t: 'Pip Picnic: every picture is redrawn about 10 times bigger, 450 to 1250 blocks, with shade, shine and spots. Tiles carry 10 to 60 ants.' },
      { g: ['pippicnic'], h: 'Ants come in swarms', t: 'Pip Picnic: ants pour out as a swarm, and a tile\u2019s run takes a second or two however big it is.' },
      { g: ['pippicnic'], np: 1, h: 'Zoom on small phones', t: 'Pip Picnic: when the blocks are tiny, pinch or double-tap the picture, or tap +, to look closer.' },
      { g: ['pippicnic'], np: 1, h: 'An ink trap', t: 'Pip Picnic Basket: an ink line walls in the whole basket. Eat the ink first, or the slots fill.' }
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
