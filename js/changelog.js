// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.300.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Long Bow and Crossbow on threat runs', t: 'Pip Climb: the Long Bow box Quiver of Four and the Crossbow box Last Bolt also give +1 max health for each threat point you pick (23 with every threat). Runs with no threats: no change.' }
    ] },
    { version: 'v1.299.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Short Bow: Calm Shot on threat runs', t: 'Pip Climb: the Short Bow box Calm Shot also gives +1 max health for each threat point you pick (23 with every threat). Runs with no threats: no change.' }
    ] },
    { version: 'v1.298.0', date: '2026-12-31', items: [
      { g: ['dice'], np: 1, h: 'Tower Shield and Oak Well tuned', t: 'Pip Climb: Bulwark blocks 2 more, Fortress keeps up to 14. Tower Shield ++ now just takes a 3 too. At level 3, Oak Well- gives 2 less mana a die.' }
    ] },
    { version: 'v1.297.0', date: '2026-12-30', items: [
      { g: ['dice'], np: 1, h: 'Acid Bow: Dissolve changed', t: 'Pip Climb: the Acid Bow box Dissolve now lets Corrode go up to 8 (was: the first shot each turn gave Corrode +1 more). The Acid Bow won too often with a full tree.' }
    ] },
    { version: 'v1.296.0', date: '2026-12-30', items: [
      { g: ['app'], h: 'A new look for Pip and Pip Town', t: 'Pip has a soft ink line, shiny button eyes and a small smile; every hat and coat still fits. Pip Town gets bright roofs, thick navy lines and a new sky.' },
      { g: ['app'], h: 'Ready to claim', t: 'Passport Collection: all you can claim sits at the top, each with its own Claim, and the tab number matches it. Open Passport on a You got card works again.' },
      { g: ['app'], h: 'Search finds more', t: 'Home search: type a game you know by another name or a short form, and find ours. Small typos, spaces and dashes are fine.' },
      { g: ['calcudoku', 'futoshiki', 'skyscrapers'], h: 'Show mistakes if you like', t: 'CalcuDoku, Futoshiki and Skyscrapers: on 6 by 6 and up, wrong numbers are not marked unless you turn on Show mistakes in More. Rule breaks always show.' },
      { g: ['spotdiff', 'pipfarm'], np: 1, h: 'Looks in Stats, bolder fields', t: 'Spot the Difference: Stats keeps a best time for each look, and Continue names the look. Pip Farm: Orchard, Paddy, Seaside and Mandarin fields go Bold Pop.' }
    ] },
    { version: 'v1.295.0', date: '2026-12-30', items: [
      { g: ['bugpath'], h: 'Free towers for new players', t: 'Bug Path: on a Desk or Garden stage, your first 2 towers are free loaners while your tree is new. A loaner sells back for its upgrades only.' },
      { g: ['bugpath'], h: 'Pause while building', t: 'Bug Path: the wave waits while a build ring or tower card is open, so you can read and pick. Turn it off in the pause menu.' }
    ] },
    { version: 'v1.294.0', date: '2026-12-30', items: [
      { g: ['kingdoms'], h: 'Map Rivals: play alone', t: 'Map Rivals: pick vs Computer, Easy or Normal, in the new game box. The computer plays its turn on your screen, one step at a time. No phone to pass.' },
      { g: ['stacktac', 'fivemoves'], h: 'Cup Cover and Five Moves solo', t: 'Cup Cover and Five Moves: More > vs Computer: Easy or Normal. You go at the bottom. The computer moves after a short pause. Undo takes back your move and its reply.' },
      { g: ['pipdefenders'], h: 'Pip Defenders: Quick Duel', t: 'Pip Defenders: Quick Duel is one villain stage, about 6 rounds, about 5 minutes. Each mode now shows how long it takes.' }
    ] },
    { version: 'v1.292.0', date: '2026-12-30', items: [
      { g: ['spotdiff'], np: 1, h: 'Puzzles at the top', t: 'Spot the Difference: tap the puzzle name at the top to pick a look and a puzzle. Before a picture starts, Pick a puzzle opens the same list.' }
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
