// Pip Hatchery data: Keepers (3 Home Keepers on every sheet, 12 dealt, 3 a game) and the 9 Big Builds (3 dealt).
// Tables only. now: goods on hire / finish ("cheer" = Cheers, "D" = danger). day: the park-day power, read by logic/park.js.
(function (root) {
  'use strict';
  var D = root.HatchData = root.HatchData || (typeof require === 'function' ? require('./dice.js') : {});
  D.HOME = [
    { id: 'fen', name: 'Fen the Fence Fixer', cost: 3, pts: 2, now: { S: 1 }, day: 'S1', text: '+1 Shield' },
    { id: 'pia', name: 'Pia the Path Pal', cost: 3, pts: 2, now: { P: 1 }, day: 'P1', text: '+1 Path before the tour' },
    { id: 'ezra', name: 'Ezra the Egg Sitter', cost: 3, pts: 2, now: { L: 1 }, day: 'hatched', text: '+1 Cheer if you hatched this season' }
  ];
  D.KEEPERS = [
    { id: 'tilly', name: 'Tilly Trailmaker', cost: 3, pts: 3, now: { P: 2 }, day: 'perWhirly', text: '+1 Cheer per Whirly' },
    { id: 'ollie', name: 'Vet Ollie', cost: 4, pts: 3, now: { S: 1 }, day: 'stop1', text: 'The first Escape each park day is stopped' },
    { id: 'bo', name: 'Keeper Bo', cost: 3, pts: 3, now: { L: 1 }, day: 'L1', text: '+1 Leaf' },
    { id: 'mai', name: 'Chef Mai', cost: 3, pts: 3, now: { C: 1 }, day: 'perHut', text: '+1 Coin per Snack Hut' },
    { id: 'kit', name: 'Ranger Kit', cost: 4, pts: 3, now: { S: 2 }, day: 'S1', text: '+1 Shield' },
    { id: 'ivy', name: 'Egg Doc Ivy', cost: 4, pts: 3, now: { X: 1 }, day: 'freeMoo', text: 'Hatch 1 Mossmoo free (pen with room)' },
    { id: 'pom', name: 'Juggler Pom', cost: 3, pts: 3, now: { cheer: 1 }, day: 'perStall', text: '+1 Cheer per Trinket Stall' },
    { id: 'bram', name: 'Banker Bram', cost: 3, pts: 3, now: { C: 2 }, day: 'emptyPurse', text: '+1 Coin if your purse is empty' },
    { id: 'hana', name: 'Hush Hana', cost: 4, pts: 3, now: {}, day: 'skipMishap', text: 'Your first Mishap is skipped' },
    { id: 'lu', name: 'Lantern Lu', cost: 3, pts: 3, now: { P: 1 }, day: 'exitTour', text: '+1 Cheer if the tour ends at an exit' },
    { id: 'rue', name: 'Handy Rue', cost: 4, pts: 3, now: { S: 1, P: 1 }, day: 'F1', text: '+1 Fang' },
    { id: 'sam', name: 'Story Sam', cost: 3, pts: 3, now: { cheer: 1 }, day: 'perKind', text: '+1 Cheer per kind of beast' }
  ];
  // shape: squares [x, y]; pts: a number, or "per" (per toured building, Whirly, Snack Hut, Muncher, Stomper).
  D.BUILDS = [
    { id: 'shell', name: 'Shell Museum', cost: 6, now: { t: 1 }, pts: 0, per: 'toured', each: 2, text: '2 per toured building', shape: [[0, 0], [1, 0], [2, 0], [1, 1]] },
    { id: 'lagoon', name: 'Splash Lagoon', cost: 8, now: { cheer: 4, D: 2 }, pts: 12, text: '12 points', shape: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },
    { id: 'nest', name: 'Nest Tower', cost: 5, now: { S: 2 }, pts: 5, day: 'S1', text: '5, and +1 Shield each park day', shape: [[0, 0], [0, 1], [0, 2], [0, 3]] },
    { id: 'egglab', name: 'Egg Lab', cost: 6, now: { X: 1 }, pts: 5, text: '5, and Hatch costs 1 less Leaf', shape: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    { id: 'slide', name: 'Puddle Slide', cost: 5, now: { w: 1 }, pts: 0, per: 'w', each: 3, text: '3 per Whirly', shape: [[0, 0], [0, 1], [0, 2], [1, 2]] },
    { id: 'picnic', name: 'Picnic Hill', cost: 5, now: { h: 1 }, pts: 0, per: 'h', each: 3, text: '3 per Snack Hut', shape: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]] },
    { id: 'glow', name: 'Glow Cave', cost: 7, now: { cheer: 3, D: 1 }, pts: 10, text: '10 points', shape: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]] },
    { id: 'moon', name: 'Moon Garden', cost: 6, now: { L: 2 }, pts: 0, per: 'muncher', each: 2, text: '2 per Muncher', shape: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },
    { id: 'bubble', name: 'Bubble Pond', cost: 7, now: { cheer: 2 }, pts: 0, per: 'stomper', each: 4, text: '4 per Stomper', shape: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1]] }
  ];
  // The first game on a phone: easy Keepers, no Big Builds.
  D.STARTER = { keepers: ['bo', 'mai', 'kit'], builds: [] };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
