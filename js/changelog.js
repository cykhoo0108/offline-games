// What's new (v1.13.0; latest 10 only since v1.132.1): newest first, in short words for players.
// Shown by whatsnew/ and the menu's "What's new" card; older versions are in
// js/changelog-old.js (loaded on tap). RELEASING: add an entry for the new CACHE_VERSION
// at the top, then move the 11th (oldest) entry to the top of js/changelog-old.js.
// tests/logic-changelog.test.js fails without the entry or with more than 10 here.
(function (root) {
  'use strict';
  var C = [
    { version: 'v1.274.0', date: '2026-12-30', items: [
      { g: ['codewords', 'word'], np: 1, h: 'Kid-safe word lists', t: 'Codewords and Word: puzzles with words like ABUSE, GUN or VODKA are no longer dealt or picked as the daily. Word still takes them as guesses. Past dailies and streaks are kept.' },
      { g: ['codewords'], np: 1, h: 'Clearer Easy clues', t: 'Codewords: over 200 Easy clues are rewritten in plain words, like BOOKS: Sets of bound pages to read. The win line says \u201can Easy\u201d.' },
      { g: ['letters'], h: 'Letter Sums: How to play', t: 'Letter Sums: How to play, with SEND + MORE = MONEY worked out. It has the rules too: the same letter is the same digit, and the first letter can\u2019t be 0.' },
      { g: ['barmodels'], np: 1, h: 'Bar Models by keyboard', t: 'Bar Models: build the whole model with the keyboard. Tab to a part, then press Enter. P6 hints read better: \u2018Adults are 1 of 4 equal parts (25%).\u2019' },
      { g: ['fractions'], np: 1, h: 'Striped ratio bars', t: 'Fraction Pieces: in the P6 ratio bar the red bits are striped and named, so you can tell the groups apart without colour.' }
    ] },
    { version: 'v1.273.0', date: '2026-12-30', items: [
      { g: ['bugpath'], np: 1, h: 'Fairer last picks', t: 'Bug Path: Pierce Shot hits its bug 16 (was 12) and the rest of its line 12, so it beats Scope on one bug too. Net Shot hits 8 (was 5): the net costs no damage.' },
      { g: ['bugpath'], np: 1, h: 'Spit keeps pace', t: 'Bug Path: the Flytrap Spit box no longer loses a spit at each meal, so Twin Head spits as often as Quick Gut.' },
      { g: ['bugpath'], np: 1, h: 'Clearer tower cards', t: 'Bug Path: Lamp, Factory and Honey Pot upgrades say \u201csame hit\u201d. The Storm Rod says it jumps only to Wet bugs: build a Rain Barrel, or take Dry Bolt.' }
    ] },
    { version: 'v1.272.0', date: '2026-12-30', items: [
      { g: ['pipdelve'], h: 'Pip Delve: pick Easy', t: 'Pip Delve: your first deal asks Easy or Normal. Easy is for new players: 28 health, and no monster Kings or Aces. Switch any time with Mode at the top.' },
      { g: ['pipdelve'], np: 1, h: 'No minus best score', t: 'Pip Delve: Best score is your best win. Before your first win it says No win yet.' },
      { g: ['pipswirl'], np: 1, h: 'First fight is Calm', t: 'Pip Swirl: a new game starts in Calm, with no clock. Your pick is kept.' },
      { g: ['pipswirl'], np: 1, h: 'Bigger fight taps', t: 'Pip Swirl: Pause, the hero cards, Timer, Calm, Tap, Undo and Go are easier to tap.' }
    ] },
    { version: 'v1.271.0', date: '2026-12-30', items: [
      { g: ['snake'], h: 'A gentle Snake start', t: 'Snake: a 3-2-1 count before the snake moves, and it goes slower until your first apple. New players start on Slow.' },
      { g: ['hive'], h: 'Hints in one tap', t: 'Middle Letter: Hints sits beside Pause, one tap away. The hive\u2019s level, Easy or Classic, shows by its code.' },
      { g: ['mancala', 'gomoku'], h: 'Clearer New game boxes', t: 'Mancala: New asks who plays: 2 players, Computer Easy or Computer Hard. Gomoku: the One tap switch is in New game too.' },
      { g: ['xiangqi'], h: 'Threats in plain words', t: 'Chinese Chess: the turn line says \u20181 piece can be taken\u2019 instead of \u2018! 1 free\u2019.' },
      { g: ['porch', 'pipflip', 'piprows'], h: 'Bigger taps, clearer text', t: 'Pip Porch and Pip Flip buttons are easier to tap, and Pip Flip\u2019s small text is bigger. Pip Rows\u2019 Sun numbers are darker.' }
    ] },
    { version: 'v1.270.0', date: '2026-12-30', items: [
      { g: ['klondike', 'golf', 'spider', 'suitsort'], h: 'Easier card taps', t: 'Klondike and Golf use the full phone width, so each column is an easy tap. Spider and Free Cells on a phone: tap a column, then tap its big card at the bottom.' },
      { g: ['wordhunt'], h: 'The clock waits', t: 'Word Hunt: the clock starts on your first letter, and stops while How to play is open.' },
      { g: ['eights'], h: 'New game in one tap', t: 'Crazy Eights: New game starts in one tap with Quick game. Your choices are under Change rules.' }
    ] },
    { version: 'v1.269.0', date: '2026-12-30', items: [
      { g: ['app'], h: 'Every game works offline', t: 'After your first visit, every game is saved for offline in the background, not just the ones on Home. Configuration shows how many are ready, like 57 of 57.' }
    ] },
    { version: 'v1.268.6', date: '2026-12-29', items: [
      { g: ['dice'], np: 1, h: 'Upgrades say it all', t: 'Pip Climb: an upgrade or + card now shows its whole rule with the new numbers, not just the change. One you cannot pay for still shows what it does.' },
      { g: ['dice'], np: 1, h: 'Card words fixed', t: 'Pip Climb: Big Quiver+, Volley, Nock+, Split Arrow+, Whetstone and Tower Shield now say exactly what they do. No change to play.' }
    ] },
    { version: 'v1.268.5', date: '2026-12-29', items: [
      { g: ['bugpath'], np: 1, h: 'Wind Up fixed', t: 'Bug Path: the Stamp Wind Up box now works as it says. After 3 s with no bug in range, the next stamp hits x1.5. Before, every stamp got it.' }
    ] },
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
