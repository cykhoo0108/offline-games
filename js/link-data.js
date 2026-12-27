// Linked games (v1.223.0, offline-apps-design/linked-games/DESIGN.md section 7): the tables only. Who is in which
// Passport page, the stamp glyph of each game, what pays what, the caps and the shop. No logic: js/link.js reads it.
// GAMES must match js/menu/games.js (id, group, stats ids): tests/logic-link.test.js checks it.
(function (root) {
  'use strict';
  var D = {
    // Passport pages, in the Home Categories order.
    PAGES: [
      { id: 'grids', name: 'Grids' }, { id: 'pics', name: 'Pictures' }, { id: 'maths', name: 'Maths' }, { id: 'word', name: 'Word' },
      { id: 'cards', name: 'Cards' }, { id: 'quick', name: 'Quick' }, { id: 'adventure', name: 'Adventure' }, { id: 'two', name: 'Two players' }
    ],
    // [game id, page, name, glyph on the stamp, stats ids when not just the game id]
    GAMES: [
      ['sudoku', 'grids', 'Sudoku', '9'], ['calcudoku', 'grids', 'CalcuDoku', '+'], ['futoshiki', 'grids', 'Futoshiki', '<'],
      ['skyscrapers', 'grids', 'Skyscrapers', '\u2302'], ['tiptoe', 'grids', 'Minesweeper', '\u2691'],
      ['nonogram', 'pics', 'Nonogram', '\u25a6'], ['dotlanes', 'pics', 'Dot Lanes', '\u2022'], ['spotdiff', 'pics', 'Spot the Difference', '\u25ce'],
      ['hidden', 'maths', 'Hidden Sums', '\u00f7', ['hidden-div', 'hidden-mul']], ['letters', 'maths', 'Letter Sums', 'AB'],
      ['target', 'maths', 'Target Sums', '\u25ce'], ['barmodels', 'maths', 'Bar Models', '\u25ad'], ['anglehunt', 'maths', 'Angle Hunt', '\u2220'],
      ['shapearea', 'maths', 'Shape Area', '\u25b3'], ['fractions', 'maths', 'Fraction Pieces', '\u00bd'],
      ['word', 'word', 'Word', 'W'], ['hive', 'word', 'Middle Letter', '\u2b21'], ['codewords', 'word', 'Codewords', '#'], ['wordhunt', 'word', 'Word Hunt', '\u2315'],
      ['suitsort', 'cards', 'FreeCell', '\u2660'], ['eights', 'cards', 'Crazy Eights', '8'], ['golf', 'cards', 'Golf', '\u26f3'],
      ['spider', 'cards', 'Spider', '\u2663'], ['klondike', 'cards', 'Klondike', 'K'], ['gin', 'cards', 'Gin Rummy', '\u2666'],
      ['pipdefenders', 'cards', 'Pip Defenders', '\u26e8'], ['pipflip', 'cards', 'Pip Flip', '\u2665'], ['piprails', 'cards', 'Pip Rails', '\u2261'],
      ['2048', 'quick', '2048', '2k'], ['snake', 'quick', 'Snake', 'S'], ['fence', 'quick', 'Hem In', '\u2b22'], ['tackwheel', 'quick', 'Tack Wheel', '\u25d4'],
      ['carpark', 'quick', 'Car Park', 'P'], ['rollbrick', 'quick', 'Roll Brick', '\u25a0'], ['pipswap', 'quick', 'Pip Swap', '\u25c9'], ['pipfarm', 'quick', 'Pip Farm', '\u2698'],
      ['chess', 'two', 'Chess', '\u265e'], ['xiangqi', 'two', 'Chinese Chess', '\u5e25'], ['animalchess', 'two', 'Animal Chess', '\u2740'],
      ['stacktac', 'two', 'Cup Cover', '\u00d7'], ['fivemoves', 'two', 'Five Moves', '5'], ['seabattle', 'two', 'Sea Battle', '\u2693'],
      ['kingdoms', 'two', 'Map Rivals', '\u2691'], ['mancala', 'two', 'Mancala', '\u2237'], ['gomoku', 'two', 'Gomoku', '\u25cf'],
      ['dice', 'adventure', 'Pip Climb', '\u2684'], ['pipburrow', 'adventure', 'Pip Burrow', '\u2229'], ['tile', 'adventure', 'Tile Crawler', '\u2b23'],
      ['bugpath', 'adventure', 'Bug Path', '\u2731'], ['pipparade', 'adventure', 'Pip Parade', '\u2691'], ['pipswirl', 'adventure', 'Pip Swirl', '\u25cc']
    ],
    // Pip Pennies. CAP: most a day from play (first win, daily, 3 dailies in a page). Stamps and pages are on top.
    PAY: { first: 1, daily: 1, cat3: 3, stamp: 5, page: 15 },
    CAP: 20,
    // Maths dailies: the 1st of the day sends a Snap, the 3rd different game a Spool (DESIGN 7.2; Q3 same day).
    MATHS: 'maths', SPOOL_AT: 3,
    // Items that wait in the Rewards box for Claim, and the og.mail.v1 box each goes to (Pip Swap takes them).
    ITEMS: [
      { id: 'snap', name: 'Snap', many: 'Snaps', game: 'pipswap', box: 'pipswapsnap' },
      { id: 'spool', name: 'Spool', many: 'Spools', game: 'pipswap', box: 'pipswapspool' }
    ],
    // The Passport shop: Pennies for Pip Swap items, sent straight to the game's mail box. BUY_CAP buys a day in all.
    SHOP: [
      { id: 'snap', name: 'Snap', price: 4, box: 'pipswapsnap' },
      { id: 'spool', name: 'Spool', price: 6, box: 'pipswapspool' },
      { id: 'moves3', name: '+3 Moves', price: 5, box: 'pipswap' }
    ],
    BUY_CAP: 3,
    LOG_MAX: 40, STICKS: 7,
    // ---- Phase 2 (v1.226.0, DESIGN.md 4): opens won in one game for another (the user's only-way links). Kept for good,
    // paid once, never sold. u: the short id (log), key: the og.link.v1 open key the other game reads, game: where it opens.
    // How each is won is in js/link.js (WINS); the task words here are the Passport's.
    OPENS: [
      { u: 'temper', key: 'dice.pact.p-temper', game: 'dice', name: 'Short Temper', what: 'Warrior pact', task: 'Beat the computer on Medium or Hard in Chess, Chinese Chess, Animal Chess or Gomoku', go: 'chess' },
      { u: 'steady', key: 'dice.pact.p-steady', game: 'dice', name: 'Steady Draw', what: 'Archer pact', task: 'Solve a Word in 4 guesses or fewer', go: 'word' },
      { u: 'spark', key: 'dice.pact.p-spark', game: 'dice', name: 'Spark Well', what: 'Mage pact', task: 'Finish 2 solo quests on Sundered Shores in Pip Rails', go: 'piprails' },
      { u: 'spite', key: 'dice.pact.p-spite', game: 'dice', name: 'Last Grudge', what: 'Guardian pact', task: 'Win 5 different Car Park levels in Medium or harder', go: 'carpark' },
      { u: 'bloom', key: 'dice.pact.p-bloom', game: 'dice', name: 'Late Bloom', what: 'Druid pact', task: 'Paint any 10 \u00d7 10 Nonogram picture', go: 'nonogram' },
      { u: 'marked', key: 'dice.pact.p-marked', game: 'dice', name: 'Marked Deck', what: 'Magician pact', task: 'Win a Sudoku Challenge (Assist off, 2 mistakes at most, first try)', go: 'sudoku' },
      { u: 'tally', key: 'bugpath.box.tally', game: 'bugpath', name: 'Tally', what: 'Bug Path box', task: 'Win a Hard Target Sums', go: 'target' },
      { u: 'ruler', key: 'bugpath.box.ruler', game: 'bugpath', name: 'Ruler', what: 'Bug Path box', task: 'Win a P6 or Challenge Angle Hunt or Shape Area', go: 'anglehunt' },
      { u: 'sparekey', key: 'bugpath.box.sparekey', game: 'bugpath', name: 'Spare Key', what: 'Bug Path box', task: 'Finish 4 solo quests on Pebble Wilds in Pip Rails', go: 'piprails' }
    ],
    CARPARK_N: 5, CARPARK_BANDS: ['medium', 'hard', 'expert'],
    // Keepsakes: stickers on a Passport page, frames; 'soon' ones are kept now and shown in their game in a later update.
    LOOKS: [
      { id: 'durian', name: 'Durian sticker', page: 'cards' }, { id: 'anvil', name: 'Anvil sticker', page: 'cards' },
      { id: 'crown', name: 'Crown sticker', page: 'cards' }, { id: 'star', name: 'Star sticker', page: 'cards' },
      { id: 'klsentral', name: 'KL Sentral Passport frame', frame: true }, { id: 'railpass', name: 'Rail Pass page prize', frame: true },
      { id: 'leaf', name: 'Leaf pencil for Pip Rails', soon: true }, { id: 'banner', name: 'Banner hat', soon: true },
      { id: 'starcliff', name: 'Starcliff door frame for Pip Climb', soon: true }
    ],
    // Pip Rails solo quests (8 a world, kept by the game): prizes at 2, 4 and 8 in a world, and at all 40. One-time, outside the cap.
    RAILS: {
      my: [{ n: 2, coins: 3 }, { n: 4, look: 'durian' }, { n: 8, coins: 10, look: 'klsentral' }],
      wilds: [{ n: 2, coins: 3 }, { n: 4, open: 'sparekey' }, { n: 8, coins: 10, look: 'leaf' }],
      shores: [{ n: 2, open: 'spark' }, { n: 4, coins: 5 }, { n: 8, coins: 10, look: 'anvil' }],
      realms: [{ n: 2, coins: 3 }, { n: 4, look: 'crown' }, { n: 8, coins: 10, look: 'banner' }],
      vale: [{ n: 2, coins: 3 }, { n: 4, look: 'star' }, { n: 8, coins: 10, look: 'starcliff' }]
    },
    RAILS_WORLD: { my: 'Malaysia', wilds: 'Pebble Wilds', shores: 'Sundered Shores', realms: 'Banner Realms', vale: 'Hollowmere Vale' },
    RAILS_ALL: { n: 40, coins: 25, look: 'railpass' }, RAILS_PER: 8,
    // Big-game milestones (Stats.link(game, key)): game.kind -> Pennies, once a key (pipswap.boss.w2). Outside the cap.
    MARKS: { 'pipswap.boss': 3, 'pipparade.boss': 3, 'bugpath.world': 5, 'dice.class': 3 },
    // Pip Farm's Trade row: pips for Pennies, once a local day (the farm takes its trade slot).
    TRADE: 2
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.OGLinkData = D;
})(typeof window !== 'undefined' ? window : globalThis);
