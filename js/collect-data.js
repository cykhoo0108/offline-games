// Linked games Phase 5.0 (v1.229.0, offline-apps-design/linked-games/phase5/NOTES.md): the Collection tables only.
// Every item, its routes and price, the sets and titles, and the festival week calendar. No logic: js/link-collect.js reads it.
// Item ids: <game>.<kind>.<name>. A route: { own: true } reads the game's own record (works with Linked games off),
// otherwise it is a link route (another game; pauses with off). Route kinds:
//   { cpu: [stats sum keys], n }   wins vs the computer from og.stats.v1 sums of that game (easy / medium / hard; Mancala cpuWin)
//   { q: world, n }  Pip Rails quests on a world   { qall: n } quests in all   { solo: [map ids], n } Pip Rails Solo games
//   { cf: key }  a link fact in og.link.v1 cf   { rails: world, n } Pip Rails quests on a world as the Passport heard them
// price: Pennies for "sooner" (none: not for sale); needs: an item that must be open first to buy it.
(function (root) {
  'use strict';
  var MED = ['medium', 'hard'];
  var C = {
    KINDS: { pieces: 'Pieces', board: 'Board', stones: 'Stones', map: 'Map', sticker: 'Sticker', mode: 'Mode' },
    // Look rows each game shows (in this order) and their default item.
    ROWS: {
      xiangqi: [{ kind: 'pieces', def: 'xiangqi.pieces.trad' }, { kind: 'board', def: 'xiangqi.board.paper' }],
      chess: [{ kind: 'board', def: 'chess.board.classic' }],
      gomoku: [{ kind: 'board', def: 'gomoku.board.paper' }, { kind: 'stones', def: 'gomoku.stones.classic' }],
      animalchess: [{ kind: 'pieces', def: 'animalchess.pieces.classic' }],
      mancala: [{ kind: 'board', def: 'mancala.board.paper' }]
    },
    ITEMS: [
      // ---- Two players. starter: free for everyone, always.
      { id: 'xiangqi.pieces.trad', game: 'xiangqi', name: 'Traditional', starter: true },
      { id: 'xiangqi.pieces.modern', game: 'xiangqi', name: 'Modern', task: 'Win 1 game vs the computer', routes: [{ own: true, cpu: ['easy', 'medium', 'hard'], n: 1 }], price: 10 },
      { id: 'xiangqi.pieces.lantern', game: 'xiangqi', name: 'Lantern', task: 'Win 1 game vs Hard', routes: [{ own: true, cpu: ['hard'], n: 1 }], price: 25 },
      { id: 'xiangqi.pieces.papercut', game: 'xiangqi', name: 'Paper Cut', task: 'Pip Rails: 4 solo quests on Banner Realms', routes: [{ rails: 'realms', n: 4 }], go: 'piprails', only: 1 },
      { id: 'xiangqi.board.paper', game: 'xiangqi', name: 'Paper', starter: true },
      { id: 'xiangqi.board.meadow', game: 'xiangqi', name: 'Meadow camp', task: 'Win 1 game vs Medium or Hard', routes: [{ own: true, cpu: MED, n: 1 }], price: 15, needs: 'xiangqi.pieces.modern' },
      { id: 'xiangqi.board.dryplain', game: 'xiangqi', name: 'Dry Plain', task: 'Win 3 games vs Medium or Hard', routes: [{ own: true, cpu: MED, n: 3 }], price: 25 },
      { id: 'chess.board.classic', game: 'chess', name: 'Classic', starter: true },
      { id: 'chess.board.marble', game: 'chess', name: 'Marble', task: 'Win 3 games vs Medium or Hard', routes: [{ own: true, cpu: MED, n: 3 }], price: 20 },
      { id: 'gomoku.board.paper', game: 'gomoku', name: 'Paper', starter: true },
      { id: 'gomoku.board.bamboo', game: 'gomoku', name: 'Bamboo', task: 'Win 3 games vs Medium or Hard', routes: [{ own: true, cpu: MED, n: 3 }], price: 15 },
      { id: 'gomoku.stones.classic', game: 'gomoku', name: 'Classic', starter: true },
      { id: 'gomoku.stones.ink', game: 'gomoku', name: 'Ink Stones', task: 'Win 1 game vs Hard', routes: [{ own: true, cpu: ['hard'], n: 1 }], price: 20 },
      { id: 'animalchess.pieces.classic', game: 'animalchess', name: 'Classic', starter: true },
      { id: 'animalchess.pieces.paper', game: 'animalchess', name: 'Paper Animals', task: 'Win 3 games vs Medium or Hard', routes: [{ own: true, cpu: MED, n: 3 }], price: 20 },
      { id: 'mancala.board.paper', game: 'mancala', name: 'Paper', starter: true },
      { id: 'mancala.board.stone', game: 'mancala', name: 'Stone', task: 'Win 5 games vs the computer', routes: [{ own: true, cpu: ['cpuWin'], n: 5 }], price: 15 },
      // ---- Pip Rails maps (places). Day = the world id, Night = world + 'b'. Malaysia Day is the classic map, free.
      { id: 'piprails.map.my', game: 'piprails', name: 'Malaysia Day', starter: true },
      { id: 'piprails.map.myb', game: 'piprails', name: 'Malaysia Night', task: '2 solo quests on Malaysia', routes: [{ own: true, q: 'my', n: 2 }], price: 15 },
      { id: 'piprails.map.wilds', game: 'piprails', name: 'Pebble Wilds Day', task: 'Finish 1 Solo game on Malaysia', routes: [{ own: true, solo: ['my', 'myb'], n: 1 }, { own: true, q: 'my', n: 1 }], price: 10 },
      { id: 'piprails.map.shores', game: 'piprails', name: 'Sundered Shores Day', task: '3 solo quests in all', routes: [{ own: true, qall: 3 }, { cf: 'dice.l1', task: 'Pip Climb: win a run at L1 or higher', go: 'dice' }] },
      { id: 'piprails.map.realms', game: 'piprails', name: 'Banner Realms Day', task: '6 solo quests in all', routes: [{ own: true, qall: 6 }, { cf: 'two.medium', task: 'Chess or Chinese Chess: win vs Medium', go: 'chess' }] },
      { id: 'piprails.map.vale', game: 'piprails', name: 'Hollowmere Vale Day', task: '10 solo quests in all', routes: [{ own: true, qall: 10 }, { cf: 'sudoku.expert', task: 'Sudoku: win an Expert, Master or Extreme', go: 'sudoku' }] },
      { id: 'piprails.map.wildsb', game: 'piprails', name: 'Pebble Wilds Night', task: '2 solo quests on Pebble Wilds', routes: [{ own: true, q: 'wilds', n: 2 }], price: 15, needs: 'piprails.map.wilds' },
      { id: 'piprails.map.shoresb', game: 'piprails', name: 'Sundered Shores Night', task: '2 solo quests on Sundered Shores', routes: [{ own: true, q: 'shores', n: 2 }], price: 15, needs: 'piprails.map.shores' },
      { id: 'piprails.map.realmsb', game: 'piprails', name: 'Banner Realms Night', task: '2 solo quests on Banner Realms', routes: [{ own: true, q: 'realms', n: 2 }], price: 15, needs: 'piprails.map.realms' },
      { id: 'piprails.map.valeb', game: 'piprails', name: 'Hollowmere Vale Night', task: '2 solo quests on Hollowmere Vale', routes: [{ own: true, q: 'vale', n: 2 }], price: 15, needs: 'piprails.map.vale' }
    ],
    // ---- Early modes (v1.230.0, Phase 5.1, PHASE5-PLUS 7.3): a harder mode a bit sooner, bought in its game with
    // Pennies, once a stage or world (keys: Bug Path stage ids, Pip Parade and Pip Swap world index). Not items: no Claim,
    // no sets; the Collection's Modes filter lists them. at: when the game offers the buy (its own check, shown as words).
    MODES: [
      { id: 'bugpath.mode.early', game: 'bugpath', name: 'Early challenge', per: 'stage', price: 30, max: 99,
        task: 'Open a stage\u2019s challenge at 2 stars, not 3', at: '2 stars on the stage (and its towers)' },
      { id: 'pipparade.mode.early', game: 'pipparade', name: 'Early Hard', per: 'world', price: 40, max: 9,
        task: 'Open a world\u2019s Hard stages before its boss win', at: 'the 4 stages before the boss won' },
      { id: 'pipswap.mode.early', game: 'pipswap', name: 'Early bosses', per: 'world', price: 30, max: 9,
        task: 'Open a world\u2019s boss gate before level 15', at: 'level 10 of the world won' }
    ],
    // ---- Try it once today (v1.230.0, Q5): one locked look a day, for one game. Looks only (these kinds).
    TRY_KINDS: ['pieces', 'board', 'stones'],
    // Which kind of thing an item is, for the Collection filters.
    PLACE: ['map'],
    // Link facts (og.link.v1 cf): set by a won Stats.record while Linked games is on, and once from og.stats.v1 (back pay).
    FACTS: {
      'dice.l1': 'Pip Climb: a run won at L1 or higher',
      'two.medium': 'Chess or Chinese Chess: a win vs Medium or Hard',
      'sudoku.expert': 'Sudoku: an Expert, Master or Extreme win'
    },
    SUDOKU_TOP: ['expert', 'master', 'extreme'],
    // ---- Festival weeks: one Home group a week, from Monday. Week 0 starts on FW_START (a Monday).
    FW_START: '2026-12-21',
    FW_ORDER: ['grids', 'pics', 'maths', 'word', 'cards', 'quick', 'two', 'adventure'],
    FW_NAME: { grids: 'Grids Week', pics: 'Pictures Week', maths: 'Maths Week', word: 'Word Week', cards: 'Card Week', quick: 'Quick Week', two: 'Two Week', adventure: 'Adventure Week' },
    FW_BONUS: 1,          // +1 on top of the first win of the day in a game of the week's group (so +2)
    FW_N: 5, FW_DAY: 5,   // the week sticker: 5 wins in the group that week, at most 5 counted a day
    // Sets: when all are owned (or open by their own route), a title.
    SETS: [
      { id: 'boardkeeper', name: 'Board Keeper', title: 'Board Keeper', items: ['xiangqi.board.meadow', 'xiangqi.board.dryplain', 'chess.board.marble', 'gomoku.board.bamboo', 'mancala.board.stone'] },
      { id: 'festfriend', name: 'Festival Friend', title: 'Festival Friend', stickers: true }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  else root.OGCollectData = C;
})(typeof window !== 'undefined' ? window : globalThis);
