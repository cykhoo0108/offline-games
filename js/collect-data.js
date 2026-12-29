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
    KINDS: { pieces: 'Pieces', board: 'Board', stones: 'Stones', map: 'Map', sticker: 'Sticker', mode: 'Mode', flag: 'Pennant', trophy: 'Gold trophy', banner: 'Class banner', tower: 'Landmark',
      back: 'Back', tiles: 'Tiles', hazard: 'Hazards', paper: 'Paper', frame: 'Frame', fest: 'Festival sticker' },
    // Look rows each game shows (in this order) and their default item.
    ROWS: {
      xiangqi: [{ kind: 'pieces', def: 'xiangqi.pieces.trad' }, { kind: 'board', def: 'xiangqi.board.paper' }],
      chess: [{ kind: 'board', def: 'chess.board.classic' }],
      gomoku: [{ kind: 'board', def: 'gomoku.board.paper' }, { kind: 'stones', def: 'gomoku.stones.classic' }],
      animalchess: [{ kind: 'pieces', def: 'animalchess.pieces.classic' }],
      mancala: [{ kind: 'board', def: 'mancala.board.paper' }],
      // v1.232.0 Phase 6: one shared card back for every card game (og.cards.looks.v1), and 3 UI-game looks
      cards: [{ kind: 'back', def: 'cards.back.classic' }],
      word: [{ kind: 'tiles', def: 'word.tiles.classic' }],
      tiptoe: [{ kind: 'hazard', def: 'tiptoe.hazard.classic' }],
      sudoku: [{ kind: 'paper', def: 'sudoku.paper.plain' }]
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
      // ---- v1.232.0 Phase 6 (offline-apps-design/linked-games/phase6/NOTES.md). Card backs: game 'cards', shared by every card
      // game. Each is won in a card game ({ won: stats id, n }: that game's wins in og.stats.v1); go: the game to open.
      { id: 'cards.back.classic', game: 'cards', name: 'Classic', starter: true, go: 'klondike' },
      { id: 'cards.back.star', game: 'cards', name: 'Star', task: 'Win 5 Klondike deals', routes: [{ own: true, won: 'klondike', n: 5, go: 'klondike' }], price: 20, go: 'klondike' },
      { id: 'cards.back.leaf', game: 'cards', name: 'Leaf', task: 'Win 5 Golf deals', routes: [{ own: true, won: 'golf', n: 5, go: 'golf' }, { rails: 'wilds', n: 4, task: 'Pip Rails: 4 solo quests on Pebble Wilds', go: 'piprails' }], price: 20, go: 'golf' },
      { id: 'cards.back.durian', game: 'cards', name: 'Durian', task: 'Win 5 Crazy Eights games vs the bots', routes: [{ own: true, won: 'eights', n: 5, go: 'eights' }, { rails: 'my', n: 4, task: 'Pip Rails: 4 solo quests on Malaysia', go: 'piprails' }], price: 20, go: 'eights' },
      { id: 'cards.back.crane', game: 'cards', name: 'Crane', task: 'Win 3 Spider games', routes: [{ own: true, won: 'spider', n: 3, go: 'spider' }], price: 25, go: 'spider' },
      { id: 'cards.back.button', game: 'cards', name: 'Button', task: 'Win 5 Gin Rummy games vs the bot', routes: [{ own: true, won: 'gin', n: 5, go: 'gin' }], price: 20, go: 'gin' },
      { id: 'cards.back.lantern', game: 'cards', name: 'Lantern', task: 'Win 5 Free Cells deals', routes: [{ own: true, won: 'suitsort', n: 5, go: 'suitsort' }], price: 20, go: 'suitsort' },
      { id: 'cards.back.thorn', game: 'cards', name: 'Thorn', task: 'Win 5 Pip Flip games vs bots', routes: [{ own: true, won: 'pipflip', n: 5, go: 'pipflip' }], price: 20, go: 'pipflip' },
      { id: 'cards.back.gold', game: 'cards', name: 'Gold', task: 'All 7 card backs (the Card Sharp set)', routes: [{ own: true, set: 'cardsharp', go: 'klondike' }], only: 1, go: 'klondike' },
      // Three UI-game looks, each won in its own game.
      { id: 'word.tiles.classic', game: 'word', name: 'Classic', starter: true },
      { id: 'word.tiles.wood', game: 'word', name: 'Wood', task: 'Win 10 Word games', routes: [{ own: true, won: 'word', n: 10 }], price: 15 },
      { id: 'tiptoe.hazard.classic', game: 'tiptoe', name: 'Classic', starter: true },
      { id: 'tiptoe.hazard.acorn', game: 'tiptoe', name: 'Acorns', task: 'Win 5 Mine Sweep games', routes: [{ own: true, won: 'tiptoe', n: 5 }], price: 15 },
      { id: 'sudoku.paper.plain', game: 'sudoku', name: 'Plain', starter: true },
      { id: 'sudoku.paper.graph', game: 'sudoku', name: 'Graph paper', task: 'Win 10 Sudoku puzzles', routes: [{ own: true, won: 'sudoku', n: 10 }], price: 10 },
      // v1.244.0 Sudoku Learn: { learn: n } lessons with Try it done (og.sudoku.learn); { learnAll: [ids] } all of them tried.
      { id: 'sudoku.paper.chalk', game: 'sudoku', name: 'Chalk board', task: 'Learn 10 Sudoku tricks', routes: [{ own: true, learn: 10 }], price: 10 },
      // Frames: a ring around your Pip (worn in the Passport, og.link.v1 frame). { set } a set done; { pages: n } Passport
      // pages with a stamp. Never on scores.
      { id: 'passport.frame.none', game: 'passport', name: 'No frame', starter: true },
      { id: 'passport.frame.klsentral', game: 'passport', name: 'KL Sentral', task: 'Pip Rails: 8 solo quests on Malaysia', routes: [{ own: true, q: 'my', n: 8, go: 'piprails' }], price: 30 },
      { id: 'passport.frame.cards', game: 'passport', name: 'Card Table', task: 'All 7 card backs (the Card Sharp set)', routes: [{ own: true, set: 'cardsharp', go: 'klondike' }], only: 1 },
      { id: 'passport.frame.board', game: 'passport', name: 'Board Keeper', task: 'The 5 boards of the Board Keeper set', routes: [{ own: true, set: 'boardkeeper', go: 'chess' }], only: 1 },
      { id: 'passport.frame.globe', game: 'passport', name: 'Globe', task: 'A stamp on all 8 Passport pages', routes: [{ pages: 8, go: 'passport' }], only: 1 },
      // ---- v1.233.0 Phase 7 (offline-apps-design/linked-games/phase7/NOTES.md): gated modes, each opened in its own game.
      // { top: n } Sudoku wins at Expert or harder (og.stats.v1 sums.top; an old Expert+ best counts 1); { stamps: n } stamped games.
      { id: 'chess.mode.shuffled', game: 'chess', name: 'Shuffled start', task: 'Win 5 games vs the computer', routes: [{ own: true, cpu: ['easy', 'medium', 'hard'], n: 5 }], price: 20 },
      { id: 'sudoku.mode.cross', game: 'sudoku', name: 'Cross', task: 'Win 5 Sudoku puzzles at Expert or harder', routes: [{ own: true, top: 5 }, { cf: 'futo.7', best: ['futoshiki', ['s7', 's7-h']], task: 'Futoshiki: win a 7 \u00d7 7', go: 'futoshiki' },
        // The v1.244.0 chapter 4 list of 7. The later Turbot fish lesson is left out on purpose (ruling): Cross stays open
        // for old saves. The task names the count, so it stays true.
        { own: true, learnAll: ['x-wing', 'skyscraper', 'kite', 'swordfish', 'xy-wing', 'xyz-wing', 'jellyfish'], task: 'Learn 7 chapter 4 tricks in Sudoku Learn' }], price: 30 },
      { id: 'nonogram.mode.pip', game: 'nonogram', name: 'Pip pack', task: 'Solve 30 Nonogram puzzles', routes: [{ own: true, won: 'nonogram', n: 30 }, { stamps: 10, task: '10 Passport stamps', go: 'passport' }], price: 25 },
      // ---- v1.234.0 Phase 7.1 (offline-apps-design/linked-games/phase7-1/NOTES.md): gated modes in adventure games.
      // { swapBoss: w } a boss of Pip Swap world w (1-7) won (og.pipswap.v1 best); { climbLv: n } a Pip Climb win at level n or
      // higher, any weapon (og.dice.meta.v1 won); { qworlds: w, n } w Pip Rails worlds with n+ quests each.
      { id: 'pipswap.mode.calm', game: 'pipswap', name: 'Calm Swap', task: 'Beat a World 2 boss', routes: [{ own: true, swapBoss: 2 }], price: 25 },
      { id: 'dice.mode.echo', game: 'dice', name: 'Echo Tower', task: 'Win 1 run at Level 2 or higher', routes: [{ own: true, climbLv: 2 }], price: 30 },
      { id: 'piprails.mode.trip', game: 'piprails', name: 'Long Trip', task: '4 quests on each of 2 worlds', routes: [{ own: true, qworlds: 2, n: 4 }], price: 40 },
      // ---- v1.238.0 Phase 7.2 (offline-apps-design/linked-games/phase7-2/NOTES.md): 3 places and a mode (Spider Red & Black, id spider.mode.two). { bpWorld: w } every
      // stage of Bug Path world w won (og.bugpath.v2 best); { spider2: n } n Spider wins at 2 or 4 suits (og.stats.v1 spider sums.w2;
      // an old save with a 2- or 4-suit best counts 1). The Pip Swap world 7 boss is { swapBoss: 7 }.
      { id: 'pipswap.map.attic', game: 'pipswap', name: 'Attic Trunk', task: 'Beat a World 7 boss', routes: [{ own: true, swapBoss: 7 }], price: 60 },
      { id: 'bugpath.map.pantry', game: 'bugpath', name: 'Pantry Raid', task: 'Win all 5 stages of The Roof', routes: [{ own: true, bpWorld: 6 }], price: 50 },
      { id: 'spider.mode.two', game: 'spider', name: 'Red & Black', task: 'Win 3 Spider games at 2 or 4 suits', routes: [{ own: true, spider2: 3 }], price: 30 },
      // ---- v1.239.0 Phase 8 (offline-apps-design/linked-games/phase8/NOTES.md): seasonal festivals. { fest: id } the festival's
      // task done (js/link-fest.js; a link route: pauses with Linked games off). fest: the festival; price: the base price, sold
      // at FEST_X times it only while its festival is not running. Stickers (game 'season') are never for sale.
      { id: 'season.fest.cny', game: 'season', name: 'Chinese New Year', fest: 'cny', task: 'Chinese New Year (15 days from New Year day): win on 5 different days', routes: [{ fest: 'cny' }], only: 1 },   // v1.240.0 (linked-games/cny/DESIGN.md)
      { id: 'season.fest.kite', game: 'season', name: 'Kite Week', fest: 'kite', task: 'Kite Week (1-7 Mar): 5 wins in 3 different groups', routes: [{ fest: 'kite' }], only: 1 },
      { id: 'season.fest.rain', game: 'season', name: 'Rain Week', fest: 'rain', task: 'Rain Week (1-7 Jun): 5 daily puzzle wins', routes: [{ fest: 'rain' }], only: 1 },
      { id: 'season.fest.lantern', game: 'season', name: 'Lantern Week', fest: 'lantern', task: 'Lantern Week (1-7 Sep): 5 card or two-player wins', routes: [{ fest: 'lantern' }], only: 1 },
      { id: 'season.fest.snow', game: 'season', name: 'Snow Week', fest: 'snow', task: 'Snow Week (15-21 Dec): wins in 7 different games', routes: [{ fest: 'snow' }], only: 1 },
      { id: 'cards.back.mandarin', game: 'cards', name: 'Mandarin', fest: 'cny', task: 'Chinese New Year (15 days from New Year day): win on 5 different days', routes: [{ fest: 'cny' }], price: 25, go: 'klondike' },
      { id: 'cards.back.kite', game: 'cards', name: 'Kite', fest: 'kite', task: 'Kite Week (1-7 Mar): 5 wins in 3 different groups', routes: [{ fest: 'kite' }], price: 25, go: 'klondike' },
      { id: 'tiptoe.hazard.rain', game: 'tiptoe', name: 'Raindrops', fest: 'rain', task: 'Rain Week (1-7 Jun): 5 daily puzzle wins', routes: [{ fest: 'rain' }], price: 25 },
      { id: 'xiangqi.board.lantern', game: 'xiangqi', name: 'Lantern River', fest: 'lantern', task: 'Lantern Week (1-7 Sep): 5 card or two-player wins', routes: [{ fest: 'lantern' }], price: 25 },
      { id: 'gomoku.stones.snow', game: 'gomoku', name: 'Snowballs', fest: 'snow', task: 'Snow Week (15-21 Dec): wins in 7 different games', routes: [{ fest: 'snow' }], price: 25 },
      // ---- Pip Rails maps (places). Day = the world id, Night = world + 'b'. Malaysia Day is the classic map, free.
      { id: 'piprails.map.my', game: 'piprails', name: 'Malaysia Day', starter: true },
      { id: 'piprails.map.myb', game: 'piprails', name: 'Malaysia Night', task: '2 solo quests on Malaysia', routes: [{ own: true, q: 'my', n: 2 }], price: 15 },
      { id: 'piprails.map.wilds', game: 'piprails', name: 'Pebble Wilds Day', task: 'Finish 1 Solo game on Malaysia', routes: [{ own: true, solo: ['my', 'myb'], n: 1 }, { own: true, q: 'my', n: 1 }], price: 10 },
      { id: 'piprails.map.shores', game: 'piprails', name: 'Sundered Shores Day', task: '3 solo quests in all', routes: [{ own: true, qall: 3 }, { cf: 'dice.l1', task: 'Pip Climb: win a run at L1 or higher', go: 'dice' }] },
      { id: 'piprails.map.realms', game: 'piprails', name: 'Banner Realms Day', task: '6 solo quests in all', routes: [{ own: true, qall: 6 }, { cf: 'two.medium', task: 'Chess or Chinese Chess: win vs Medium', go: 'chess', from: ['chess', 'xiangqi'] }] },
      { id: 'piprails.map.vale', game: 'piprails', name: 'Hollowmere Vale Day', task: '10 solo quests in all', routes: [{ own: true, qall: 10 }, { cf: 'sudoku.expert', task: 'Sudoku: win an Expert, Master or Extreme', go: 'sudoku' }] },
      { id: 'piprails.map.wildsb', game: 'piprails', name: 'Pebble Wilds Night', task: '2 solo quests on Pebble Wilds', routes: [{ own: true, q: 'wilds', n: 2 }], price: 15, needs: 'piprails.map.wilds' },
      { id: 'piprails.map.shoresb', game: 'piprails', name: 'Sundered Shores Night', task: '2 solo quests on Sundered Shores', routes: [{ own: true, q: 'shores', n: 2 }], price: 15, needs: 'piprails.map.shores' },
      { id: 'piprails.map.realmsb', game: 'piprails', name: 'Banner Realms Night', task: '2 solo quests on Banner Realms', routes: [{ own: true, q: 'realms', n: 2 }], price: 15, needs: 'piprails.map.realms' },
      { id: 'piprails.map.valeb', game: 'piprails', name: 'Hollowmere Vale Night', task: '2 solo quests on Hollowmere Vale', routes: [{ own: true, q: 'vale', n: 2 }], price: 15, needs: 'piprails.map.vale' },
      { id: 'piprails.map.kite', game: 'piprails', name: 'Kite Coast Day', task: '16 solo quests in all', routes: [{ own: true, qall: 16 }], price: 40 },   // v1.238.0 Phase 7.2
      { id: 'piprails.map.kiteb', game: 'piprails', name: 'Kite Coast Night', task: '4 solo quests on Kite Coast', routes: [{ own: true, q: 'kite', n: 4 }], price: 30, needs: 'piprails.map.kite' },
      // ---- v1.231.0 Pip Climb Mastery (offline-apps-design/linked-games/mastery/DESIGN.md): Pip Town pieces. Own routes read
      // og.dice.meta.v1 won.w (Pip Climb's own record). climb: a weapon, t 1 = an L3 win, t 2 = an L3 win with CLIMB.PTS+ threat points.
      // climbAll: a class's weapons (or '*' all 22) at tier t. secret: hidden until Pip Climb opens it. only: never for sale.
      // Warrior
      { id: 'dice.flag.sword', game: 'dice', name: 'Sword pennant', task: 'Win L3 with the Sword', routes: [{ own: true, climb: 'sword', t: 1 }], only: 1 },
      { id: 'dice.trophy.sword', game: 'dice', name: 'Gold Sword', task: 'Win L3+5 or higher with the Sword', routes: [{ own: true, climb: 'sword', t: 2 }], only: 1 },
      { id: 'dice.flag.dual', game: 'dice', name: 'Dual Swords pennant', task: 'Win L3 with the Dual Swords', routes: [{ own: true, climb: 'dual', t: 1 }], only: 1 },
      { id: 'dice.trophy.dual', game: 'dice', name: 'Gold Dual Swords', task: 'Win L3+5 or higher with the Dual Swords', routes: [{ own: true, climb: 'dual', t: 2 }], only: 1 },
      { id: 'dice.flag.long', game: 'dice', name: 'Long Sword pennant', task: 'Win L3 with the Long Sword', routes: [{ own: true, climb: 'long', t: 1 }], only: 1 },
      { id: 'dice.trophy.long', game: 'dice', name: 'Gold Long Sword', task: 'Win L3+5 or higher with the Long Sword', routes: [{ own: true, climb: 'long', t: 2 }], only: 1 },
      { id: 'dice.flag.fire', game: 'dice', name: 'Fire Sword pennant', task: 'Win L3 with the Fire Sword', routes: [{ own: true, climb: 'fire', t: 1 }], only: 1 },
      { id: 'dice.trophy.fire', game: 'dice', name: 'Gold Fire Sword', task: 'Win L3+5 or higher with the Fire Sword', routes: [{ own: true, climb: 'fire', t: 2 }], only: 1 },
      { id: 'dice.banner.warrior', game: 'dice', name: 'Warrior banner', task: 'A pennant for all 4 Warrior weapons', routes: [{ own: true, climbAll: 'warrior', t: 1 }], only: 1 },
      // Archer
      { id: 'dice.flag.short', game: 'dice', name: 'Short Bow pennant', task: 'Win L3 with the Short Bow', routes: [{ own: true, climb: 'short', t: 1 }], only: 1 },
      { id: 'dice.trophy.short', game: 'dice', name: 'Gold Short Bow', task: 'Win L3+5 or higher with the Short Bow', routes: [{ own: true, climb: 'short', t: 2 }], only: 1 },
      { id: 'dice.flag.longbow', game: 'dice', name: 'Long Bow pennant', task: 'Win L3 with the Long Bow', routes: [{ own: true, climb: 'longbow', t: 1 }], only: 1 },
      { id: 'dice.trophy.longbow', game: 'dice', name: 'Gold Long Bow', task: 'Win L3+5 or higher with the Long Bow', routes: [{ own: true, climb: 'longbow', t: 2 }], only: 1 },
      { id: 'dice.flag.cross', game: 'dice', name: 'Crossbow pennant', task: 'Win L3 with the Crossbow', routes: [{ own: true, climb: 'cross', t: 1 }], only: 1 },
      { id: 'dice.trophy.cross', game: 'dice', name: 'Gold Crossbow', task: 'Win L3+5 or higher with the Crossbow', routes: [{ own: true, climb: 'cross', t: 2 }], only: 1 },
      { id: 'dice.flag.acid', game: 'dice', name: 'Acid Bow pennant', task: 'Win L3 with the Acid Bow', routes: [{ own: true, climb: 'acid', t: 1 }], only: 1 },
      { id: 'dice.trophy.acid', game: 'dice', name: 'Gold Acid Bow', task: 'Win L3+5 or higher with the Acid Bow', routes: [{ own: true, climb: 'acid', t: 2 }], only: 1 },
      { id: 'dice.banner.archer', game: 'dice', name: 'Archer banner', task: 'A pennant for all 4 Archer weapons', routes: [{ own: true, climbAll: 'archer', t: 1 }], only: 1 },
      // Mage
      { id: 'dice.flag.oak', game: 'dice', name: 'Oak Well pennant', task: 'Win L3 with the Oak Well', routes: [{ own: true, climb: 'oak', t: 1 }], only: 1 },
      { id: 'dice.trophy.oak', game: 'dice', name: 'Gold Oak Well', task: 'Win L3+5 or higher with the Oak Well', routes: [{ own: true, climb: 'oak', t: 2 }], only: 1 },
      { id: 'dice.flag.firestaff', game: 'dice', name: 'Fire Well pennant', task: 'Win L3 with the Fire Well', routes: [{ own: true, climb: 'firestaff', t: 1 }], only: 1 },
      { id: 'dice.trophy.firestaff', game: 'dice', name: 'Gold Fire Well', task: 'Win L3+5 or higher with the Fire Well', routes: [{ own: true, climb: 'firestaff', t: 2 }], only: 1 },
      { id: 'dice.flag.rune', game: 'dice', name: 'Rune Well pennant', task: 'Win L3 with the Rune Well', routes: [{ own: true, climb: 'rune', t: 1 }], only: 1 },
      { id: 'dice.trophy.rune', game: 'dice', name: 'Gold Rune Well', task: 'Win L3+5 or higher with the Rune Well', routes: [{ own: true, climb: 'rune', t: 2 }], only: 1 },
      { id: 'dice.flag.storm', game: 'dice', name: 'Storm Well pennant', task: 'Win L3 with the Storm Well', routes: [{ own: true, climb: 'storm', t: 1 }], only: 1 },
      { id: 'dice.trophy.storm', game: 'dice', name: 'Gold Storm Well', task: 'Win L3+5 or higher with the Storm Well', routes: [{ own: true, climb: 'storm', t: 2 }], only: 1 },
      { id: 'dice.banner.mage', game: 'dice', name: 'Mage banner', task: 'A pennant for all 4 Mage weapons', routes: [{ own: true, climbAll: 'mage', t: 1 }], only: 1 },
      // Guardian
      { id: 'dice.flag.tower', game: 'dice', name: 'Tower Shield pennant', task: 'Win L3 with the Tower Shield', routes: [{ own: true, climb: 'tower', t: 1 }], only: 1 },
      { id: 'dice.trophy.tower', game: 'dice', name: 'Gold Tower Shield', task: 'Win L3+5 or higher with the Tower Shield', routes: [{ own: true, climb: 'tower', t: 2 }], only: 1 },
      { id: 'dice.flag.spiked', game: 'dice', name: 'Spiked Shield pennant', task: 'Win L3 with the Spiked Shield', routes: [{ own: true, climb: 'spiked', t: 1 }], only: 1 },
      { id: 'dice.trophy.spiked', game: 'dice', name: 'Gold Spiked Shield', task: 'Win L3+5 or higher with the Spiked Shield', routes: [{ own: true, climb: 'spiked', t: 2 }], only: 1 },
      { id: 'dice.flag.mace', game: 'dice', name: 'Grudge Mace pennant', task: 'Win L3 with the Grudge Mace', routes: [{ own: true, climb: 'mace', t: 1 }], only: 1 },
      { id: 'dice.trophy.mace', game: 'dice', name: 'Gold Grudge Mace', task: 'Win L3+5 or higher with the Grudge Mace', routes: [{ own: true, climb: 'mace', t: 2 }], only: 1 },
      { id: 'dice.flag.bash', game: 'dice', name: 'Shove Shield pennant', task: 'Win L3 with the Shove Shield', routes: [{ own: true, climb: 'bash', t: 1 }], only: 1 },
      { id: 'dice.trophy.bash', game: 'dice', name: 'Gold Shove Shield', task: 'Win L3+5 or higher with the Shove Shield', routes: [{ own: true, climb: 'bash', t: 2 }], only: 1 },
      { id: 'dice.banner.guardian', game: 'dice', name: 'Guardian banner', task: 'A pennant for all 4 Guardian weapons', routes: [{ own: true, climbAll: 'guardian', t: 1 }], only: 1 },
      // Druid
      { id: 'dice.flag.bear', game: 'dice', name: 'Bear pennant', task: 'Win L3 with the Bear', routes: [{ own: true, climb: 'bear', t: 1 }], only: 1 },
      { id: 'dice.trophy.bear', game: 'dice', name: 'Gold Bear', task: 'Win L3+5 or higher with the Bear', routes: [{ own: true, climb: 'bear', t: 2 }], only: 1 },
      { id: 'dice.flag.wolf', game: 'dice', name: 'Wolf pennant', task: 'Win L3 with the Wolf', routes: [{ own: true, climb: 'wolf', t: 1 }], only: 1 },
      { id: 'dice.trophy.wolf', game: 'dice', name: 'Gold Wolf', task: 'Win L3+5 or higher with the Wolf', routes: [{ own: true, climb: 'wolf', t: 2 }], only: 1 },
      { id: 'dice.flag.wyvern', game: 'dice', name: 'Wyvern pennant', task: 'Win L3 with the Wyvern', routes: [{ own: true, climb: 'wyvern', t: 1 }], only: 1 },
      { id: 'dice.trophy.wyvern', game: 'dice', name: 'Gold Wyvern', task: 'Win L3+5 or higher with the Wyvern', routes: [{ own: true, climb: 'wyvern', t: 2 }], only: 1 },
      { id: 'dice.flag.owl', game: 'dice', name: 'Owl pennant', task: 'Win L3 with the Owl', routes: [{ own: true, climb: 'owl', t: 1 }], only: 1 },
      { id: 'dice.trophy.owl', game: 'dice', name: 'Gold Owl', task: 'Win L3+5 or higher with the Owl', routes: [{ own: true, climb: 'owl', t: 2 }], only: 1 },
      { id: 'dice.banner.druid', game: 'dice', name: 'Druid banner', task: 'A pennant for all 4 Druid weapons', routes: [{ own: true, climbAll: 'druid', t: 1 }], only: 1 },
      // Magician
      { id: 'dice.flag.hands', game: 'dice', name: 'Cardician pennant', task: 'Win L3 with the Cardician', routes: [{ own: true, climb: 'hands', t: 1 }], only: 1 },
      { id: 'dice.trophy.hands', game: 'dice', name: 'Gold Cardician', task: 'Win L3+5 or higher with the Cardician', routes: [{ own: true, climb: 'hands', t: 2 }], only: 1 },
      { id: 'dice.flag.arms', game: 'dice', name: 'Armsmaster pennant', task: 'Win L3 with the Armsmaster', routes: [{ own: true, climb: 'arms', t: 1 }], only: 1, secret: 'arms' },
      { id: 'dice.trophy.arms', game: 'dice', name: 'Gold Armsmaster', task: 'Win L3+5 or higher with the Armsmaster', routes: [{ own: true, climb: 'arms', t: 2 }], only: 1, secret: 'arms' },
      { id: 'dice.banner.magician', game: 'dice', name: 'Magician banner', task: 'A pennant for both Magician weapons', routes: [{ own: true, climbAll: 'magician', t: 1 }], only: 1 },
      { id: 'dice.tower.climb', game: 'dice', name: 'Climb Tower', task: 'A gold trophy for all 22 weapons', routes: [{ own: true, climbAll: '*', t: 2 }], only: 1 }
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
    TRY_KINDS: ['pieces', 'board', 'stones', 'back', 'tiles', 'hazard', 'paper'],
    // Pip Climb Mastery: the classes in cover order and their weapons (games/dice/logic/core.js D.CLASSES), the Tier 2 points.
    CLIMB: {
      PTS: 5,
      MAX: 23,   // DiceMeta.MAX_PTS: the most threat points a run can have
      order: ['warrior', 'archer', 'mage', 'guardian', 'druid', 'magician'],
      cls: {
        warrior: { name: 'Warrior', weapons: ['sword', 'dual', 'long', 'fire'] },
        archer: { name: 'Archer', weapons: ['short', 'longbow', 'cross', 'acid'] },
        mage: { name: 'Mage', weapons: ['oak', 'firestaff', 'rune', 'storm'] },
        guardian: { name: 'Guardian', weapons: ['tower', 'spiked', 'mace', 'bash'] },
        druid: { name: 'Druid', weapons: ['bear', 'wolf', 'wyvern', 'owl'] },
        magician: { name: 'Magician', weapons: ['hands', 'arms'] }
      },
      names: { sword: 'Sword', dual: 'Dual Swords', long: 'Long Sword', fire: 'Fire Sword', short: 'Short Bow', longbow: 'Long Bow', cross: 'Crossbow', acid: 'Acid Bow',
        oak: 'Oak Well', firestaff: 'Fire Well', rune: 'Rune Well', storm: 'Storm Well', tower: 'Tower Shield', spiked: 'Spiked Shield', mace: 'Grudge Mace', bash: 'Shove Shield',
        bear: 'Bear', wolf: 'Wolf', wyvern: 'Wyvern', owl: 'Owl', hands: 'Cardician', arms: 'Armsmaster' }
    },
    // Which kind of thing an item is, for the Collection filters.
    PLACE: ['map'],
    // Link facts (og.link.v1 cf): set by a won Stats.record while Linked games is on, and once from og.stats.v1 (back pay).
    FACTS: {
      'dice.l1': 'Pip Climb: a run won at L1 or higher',
      'two.medium': 'Chess or Chinese Chess: a win vs Medium or Hard',
      'sudoku.expert': 'Sudoku: an Expert, Master or Extreme win',
      'futo.7': 'Futoshiki: a 7 x 7 win'   // v1.233.0 Phase 7
    },
    // v1.233.0 the gated modes, in the Collection's Modes filter (their tiles and sheets say "a mode").
    GATED: ['chess.mode.shuffled', 'sudoku.mode.cross', 'nonogram.mode.pip', 'pipswap.mode.calm', 'dice.mode.echo', 'piprails.mode.trip', 'spider.mode.two'],   // v1.234.0 + 3, v1.238.0 + 1
    SUDOKU_TOP: ['expert', 'master', 'extreme'],
    // ---- v1.239.0 Phase 8: the 4 seasonal festivals, 7 local days each (m: month, from / to: days). task: how wins count
    //   groups: n wins from k different Home groups; daily: n daily wins; pages: n wins in games of those groups; games: wins in n different games.
    // items: its Collection pieces (sticker first), wear: its Pip item. FEST_DAY: wins counted a day. FEST_X: the shop's
    // price times. FEST_PAY: Pennies when the task is done again with every piece owned (once a festival a year).
    // v1.240.0 Chinese New Year (offline-apps-design/linked-games/cny/DESIGN.md): no m / from / to; dates: its New Year day
    // a year ('MM-DD', an offline table, checked to 2046), len: days from it (to Chap Goh Mei, day 15), cut the day before
    // another festival starts. task 'days': wins on n different days. pkt: Pennies in a red packet on the first win of each
    // of its days (not in the day cap). A year with no date: it does not run.
    FESTS: [
      { id: 'cny', name: 'Chinese New Year', len: 15, dates: { 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08', 2036: '01-28',
        2037: '02-15', 2038: '02-04', 2039: '01-24', 2040: '02-12', 2041: '02-01', 2042: '01-22', 2043: '02-10', 2044: '01-30', 2045: '02-17', 2046: '02-06' },
        task: 'days', n: 5, pkt: 2, what: 'win on 5 different days', items: ['season.fest.cny', 'cards.back.mandarin'], wear: 'avatar.hat.lion', go: '' },
      { id: 'kite', name: 'Kite Week', m: 3, from: 1, to: 7, task: 'groups', n: 5, k: 3, what: '5 wins in 3 different groups', items: ['season.fest.kite', 'cards.back.kite'], wear: 'avatar.hat.kite', go: '' },
      { id: 'rain', name: 'Rain Week', m: 6, from: 1, to: 7, task: 'daily', n: 5, what: '5 daily puzzle wins', items: ['season.fest.rain', 'tiptoe.hazard.rain'], wear: 'avatar.hat.umbrella', go: 'sudoku' },
      { id: 'lantern', name: 'Lantern Week', m: 9, from: 1, to: 7, task: 'pages', pages: ['cards', 'two'], n: 5, what: '5 card or two-player wins', items: ['season.fest.lantern', 'xiangqi.board.lantern'], wear: 'avatar.badge.lantern', go: 'klondike' },
      { id: 'snow', name: 'Snow Week', m: 12, from: 15, to: 21, task: 'games', n: 7, what: 'wins in 7 different games', items: ['season.fest.snow', 'gomoku.stones.snow'], wear: 'avatar.coat.snow', go: '' }
    ],
    FEST_DAY: 5, FEST_X: 2, FEST_PAY: 10,
    BOOK_N: 4,   // v1.240.0 the Festival Book: pieces of 4 different festivals (of 5), so every old owner stays done
    // ---- Festival weeks: one Home group a week, from Monday. Week 0 starts on FW_START (a Monday).
    FW_START: '2026-12-21',
    FW_ORDER: ['grids', 'pics', 'maths', 'word', 'cards', 'quick', 'two', 'adventure'],
    FW_NAME: { grids: 'Grids Week', pics: 'Pictures Week', maths: 'Maths Week', word: 'Word Week', cards: 'Card Week', quick: 'Quick Week', two: 'Two Week', adventure: 'Adventure Week' },
    FW_BONUS: 1,          // +1 on top of the first win of the day in a game of the week's group (so +2)
    FW_N: 5, FW_DAY: 5,   // the week sticker: 5 wins in the group that week, at most 5 counted a day
    // Sets: when all are owned (or open by their own route), a title.
    SETS: [
      { id: 'boardkeeper', name: 'Board Keeper', title: 'Board Keeper', items: ['xiangqi.board.meadow', 'xiangqi.board.dryplain', 'chess.board.marble', 'gomoku.board.bamboo', 'mancala.board.stone'], unit: 'boards', gives: ['passport.frame.board'] },
      { id: 'cardsharp', name: 'Card Sharp', title: 'Card Sharp', unit: 'card backs', items: ['cards.back.star', 'cards.back.leaf', 'cards.back.durian', 'cards.back.crane',
        'cards.back.button', 'cards.back.lantern', 'cards.back.thorn'], gives: ['cards.back.gold', 'passport.frame.cards'] },
      { id: 'climbmaster', name: 'Climb Master', title: 'Climb Master', unit: 'gold trophies', items: ['dice.trophy.sword', 'dice.trophy.dual', 'dice.trophy.long', 'dice.trophy.fire',
        'dice.trophy.short', 'dice.trophy.longbow', 'dice.trophy.cross', 'dice.trophy.acid', 'dice.trophy.oak', 'dice.trophy.firestaff', 'dice.trophy.rune', 'dice.trophy.storm',
        'dice.trophy.tower', 'dice.trophy.spiked', 'dice.trophy.mace', 'dice.trophy.bash', 'dice.trophy.bear', 'dice.trophy.wolf', 'dice.trophy.wyvern', 'dice.trophy.owl',
        'dice.trophy.hands', 'dice.trophy.arms'] },
      // v1.239.0 Phase 8: the 8 week stickers set is Week Keeper now; Festival Friend is the Festival Book's title (no one could own it yet).
      { id: 'weekkeeper', name: 'Week Keeper', title: 'Week Keeper', stickers: true },
      { id: 'festbook', name: 'Festival Book', title: 'Festival Friend', fests: true, unit: 'festivals' }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = require('./collect-looks.js').add(C);   // v1.261.0 the 4 adventure-game Looks rows
  else root.OGCollectData = C;   // js/collect-looks.js (the next script) adds them on a page
})(typeof window !== 'undefined' ? window : globalThis);
