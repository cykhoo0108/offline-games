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
    LOG_MAX: 40, STICKS: 7
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.OGLinkData = D;
})(typeof window !== 'undefined' ? window : globalThis);
