// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.268.4', date: '2026-12-29', items: [
      { g: ['dice'], np: 1, h: 'Slow Bloom pays off', t: 'Pip Climb: Slow Bloom comes only while your weapon is plain or \u2212. The floor 2 boss lifts it 3 steps; a step past ++ is a free notch.' },
      { g: ['dice'], np: 1, h: 'Path pick kept', t: 'Pip Climb: a weapon that jumps past + at a boss still gets its path pick.' }
    ] },
    { version: 'v1.268.3', date: '2026-12-29', items: [
      { g: ['dice'], np: 1, h: 'A clear foe header', t: 'Pip Climb: the foe\u2019s name, marks and statuses no longer sit on each other. The name keeps one line, marks and statuses get a row each, and the health bar is red.' },
      { g: ['dice'], np: 1, h: 'Card lines wrap', t: 'Pip Climb: with Short text a card line wraps to 2 lines instead of stopping mid-word, in a fight and when you pick or drop a card.' },
      { g: ['dice'], np: 1, h: 'Dull says why', t: 'Pip Climb: when Dull cuts a 1, the card says so (heal 1 \u2212 1 Dull = 0) and so does the log.' },
      { g: ['dice'], np: 1, h: 'Offers say it all', t: 'Pip Climb: a card offer shows its whole rule (Magic Quiver\u2019s 3 arrows, a quest). Upgrades show Now and Then. Camps show your HP and what Sleep makes it.' },
      { g: ['dice'], np: 1, h: 'Icons stay in the line', t: 'Pip Climb: artifact and gift texts keep their icons inside the sentence, and a gift\u2019s But: has its own line.' }
    ] },
    { version: 'v1.268.2', date: '2026-12-29', items: [
      { g: ['bugpath'], np: 1, h: 'Garden fills the page', t: 'Bug Path: on a phone held sideways the garden backdrop now reaches the bottom of the page, under the tower bar.' },
      { g: ['pipdelve'], np: 1, h: 'No zoom on the cards', t: 'Pip Delve: a pinch or a double tap on the cards no longer zooms the page, as in the other games.' }
    ] },
    { version: 'v1.268.1', date: '2026-12-29', items: [
      { g: ['pipswap'], h: 'Replay the new boards', t: 'Pip Swap: Replay new boards, on the Worlds screen, clears old stars on the 20 new-board levels to win them fresh. They stay open; all else stays.' }
    ] },
    { version: 'v1.268.0', date: '2026-12-29', items: [
      { g: ['bugpath'], h: 'New: 5 extra maps', t: 'Bug Path: 5 extra maps. Two Doors Down (Garden): two gates meet at a hole, then the stairs. Twin Spiral: In and Out (Kitchen): the same arms, walked both ways.' },
      { g: ['bugpath'], h: 'Bridges and far walls', t: 'Bug Path: Over and Under (Attic) crosses on two bridges. Swap Lanes (Garage) comes up at the far wall. Each opens at stage 3 of its world, under the stage card.' }
    ] },
    { version: 'v1.267.0', date: '2026-12-29', items: [
      { g: ['pipdelve'], h: 'New: Pip Delve', t: 'Pip Delve: a dungeon in one deck of cards. Each room is 4 cards: pick 3. Fight monsters, take weapons, drink potions, and get through the deck alive. Daily deal, deal codes and an Easy mode.' }
    ] },
    { version: 'v1.266.0', date: '2026-12-29', items: [
      { g: ['sudoku'], h: 'New lesson: Turbot fish', t: 'Sudoku Learn: a new Turbot fish lesson after 2-String Kite, with links to Skyscraper, Kite and X-Chain. The Next trick hint now links to it. Your stars stay.' }
    ] },
    { version: 'v1.265.0', date: '2026-12-29', items: [
      { g: ['pippicnic'], h: 'New game: Pip Picnic', t: 'Pip Picnic: tap an ant nest and its ants eat every pixel of their colour they can reach. Other colours are walls, and each nest sends one swarm. 5 levels to try.' }
    ] },
    { version: 'v1.264.0', date: '2026-12-29', items: [
      { g: ['pipswap'], h: 'Pip Swap: boards that move', t: 'Pip Swap: 7 new boards. A tin that turns, a table that tips, a seesaw, a tape to the shears, a spinning core, a sleeve with joined edges and dust sheets.' },
      { g: ['pipswap'], h: 'New shapes and bosses', t: 'Pip Swap: 5 new board shapes and 5 new bosses across the worlds. A new board shows a one-screen tip the first time. Your stars and cleared levels stay.' }
    ] },
    { version: 'v1.263.0', date: '2026-12-29', items: [
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden', 'letters'], h: 'New: Simulate your tries', t: 'Sudoku and 5 maths games: tap Simulate by the timer to copy your board. Try any digit free: no mistakes, nothing checked.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'hidden', 'letters'], h: 'Reset or Submit', t: 'Reset the clone puts your board back. Submit to board puts your tries on it, judged as if typed now. One Undo takes it back.' },
      { g: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers'], h: 'One tap fills notes', t: 'In Simulate, More > Fill notes notes every digit each empty square can still take: row, column and, in Sudoku, box.' },
      { g: ['app'], h: 'Not a hint', t: 'Simulate and Fill notes are not hints. A win after them gets the same stars, stamps, Pennies, best times and streaks.' }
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
