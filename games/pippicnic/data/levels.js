// Pip Picnic levels (v3: grid tray, tray parts, 4 Worlds): data only, made by tools/pippicnic-levels.js from
// the pictures in tools/pippicnic-art.js and tools/pippicnic-art2.js (our own art). rows: '.' empty, a letter a
// block; pal: letter -> [colour, name]; slots: active slots at the start; tray: the grid (logic/grid.js has the cell
// marks); line: a winning list of cell taps (Hint follows it while your taps do). tests/logic-pippicnic.test.js
// checks every level: exact counts, the line wins, and the casual-bot win % in its band.
(function (root) {
  'use strict';
  var LEVELS = [
    { id: 1, world: 1, name: 'Ice cream', slots: 3,
      tip: 'Tap a tile in the top row. It takes a free slot and its ants eat that many blocks.',
      pal: { m: ['#7a1f3a', 'Plum'], p: ['#f28cb4', 'Pink'], r: ['#d8413a', 'Red'], w: ['#f8ecd0', 'Cream'], n: ['#7b4a26', 'Brown'], o: ['#ef8a26', 'Orange'] },
      rows: [
        '..............mmm.............',
        '............ppmmmm............',
        '..........ppppmmmmpr..........',
        '........ppppppmmmppppr........',
        '.......pppppppppppppppr.......',
        '......pppppppppppppppppr......',
        '......pppwwwwppppppppppr......',
        '.....pppwwwwwwppppppppppr.....',
        '.....pppwwwwwpppppppppppr.....',
        '.....pppppwwppppppppppppr.....',
        '....pppppppppppppppppppppr....',
        '....pppppppppppppppppppppr....',
        '....pppppppppppppppppppppr....',
        '....rppppppppppppppppppppr....',
        '.....pppppppppppppppppppr.....',
        '.....ppppppppppppppppppppr....',
        '.....rpppppppppppppppppppr....',
        '......pppppppppppppppppprr....',
        '......nppppppppppppppppo......',
        '.......pppppppppppppppr.......',
        '.......onppppppppppppoo.......',
        '........onppppppppppon........',
        '.........onoopppponoo.........',
        '.........nononononono.........',
        '..........oonooonooo..........',
        '..........ononononon..........',
        '...........ooonooon...........',
        '...........nononono...........',
        '............nooono............',
        '............ononon............',
        '.............onoo.............',
        '..............on..............',
        '..............................'
      ],
      tray: { w: 8, cells:
        'p5 p8 p6 p7 p7 o5 p8 p7 ' +
        'r9 p7 p7 o8 p9 w6 p5 p8 ' +
        'o9 o9 p8 o6 o7 p5 p6 p9 ' +
        'p7 p10 p7 p7 p4 p5 p10 r5 ' +
        'p7 p4 p11 p10 p6 p5 p7 n7 ' +
        'n6 p6 r6 p7 p7 w5 p10 p5 ' +
        'p9 n10 p7 m6 p7 p10 n9 p6 ' +
        'm8 p5 w6 o8 p10 p7 p5 p9' },
      line: [1,7,5,4,0,6,14,2,22,23,9,15,17,8,31,18,16,3,10,39,26,25,12,30,29,20,11,28,27,21,36,47,24,38,19,34,35,55,32,54,63,44,62,52,45,51,59,58,43,46,40,48,42,41,50,53,60,56,61,33,37,13,49,57] },
    { id: 2, world: 1, name: 'Toadstool', slots: 3,
      tip: 'Taking a tile opens the one under it. Dim tiles are closed for now.',
      pal: { r: ['#d8413a', 'Red'], s: ['#9fd6ee', 'Sky'], m: ['#7a1f3a', 'Plum'], w: ['#f8ecd0', 'Cream'], o: ['#ef8a26', 'Orange'] },
      rows: [
        '...............................',
        '...............................',
        '..............rrr..............',
        '..........rrrrrrrrrrrr.........',
        '.......rrrrrrrsssrrrrrrr.......',
        '......rrrrrrrsssssrrrrrrr......',
        '.....rrrrrrrrsssssrrrrrrrrr....',
        '....rrrrrrrrrsssssrrrrrrrrrr...',
        '...rrrrrrrrrrrsssrrrrrrrrrrr...',
        '..rrrrrsssrrrrrrrrrrrssrrrrrr..',
        '..rrrrsssssrrrrrrrrrssssrrrrrr.',
        '.rrrrrssssrrrrrrrrrrssssrrrrrr.',
        '.rrrrrrsssrrrrrrrrrrssssrrrrrr.',
        '.rrrrrrrrrrssrrrrrrrrssrrrrrrrr',
        '.rrrssrrrrrssrrrrrsssrrrrssrrrr',
        'mrrrssrrrrrssrrrrrsssrrrrssrrrm',
        '.mmmmmmmrrrrrrrrrrrrrrrmmmmmmm.',
        '........mmmmmmmmmmmmmmm........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwo...........',
        '...........wwwwwwwwwo..........',
        '............wwwwwww............',
        '...............................'
      ],
      tray: { w: 8, cells:
        'r12 r9 r8 r11 r8 r9 w5 s8 ' +
        'r5 w8 w6 w7 r6 s9 w11 r11 ' +
        'r12 w8 s6 r11 r7 w6 r9 r6 ' +
        'r9 r11 r11 s7 r6 m4 s5 r5 ' +
        's5 w10 w9 r8 s13 w13 r9 r8 ' +
        's8 r9 r7 r11 r6 m10 r5 r6 ' +
        '- s11 w5 r11 m7 w8 r8 - ' +
        '- - m10 o11 r5 r8 - -' },
      line: [6,5,1,9,2,3,17,16,7,15,0,25,13,23,10,31,12,30,14,21,26,38,4,46,29,47,20,37,22,27,33,41,18,34,36,40,35,44,24,43,11,45,53,28,32,42,19,49,8,39,61,50,60,52,59,54,51,58] },
    { id: 3, world: 1, name: 'Cherries', slots: 3,
      tip: 'A tile whose blocks are walled in waits in its slot, then eats once a way opens.',
      pal: { g: ['#6bbf45', 'Green'], n: ['#7b4a26', 'Brown'], d: ['#2f6a36', 'Leaf'], r: ['#d8413a', 'Red'], m: ['#7a1f3a', 'Plum'], w: ['#f8ecd0', 'Cream'] },
      rows: [
        '.................................',
        '.................................',
        '....................gggggggg.....',
        '..................nggggggggggg...',
        '.................ngggggdddddddd..',
        '.................nddddddddddddg..',
        '................nngggggggggggg...',
        '................nn.nggggggggg....',
        '...............nnn.nn............',
        '..............nnn..nnn...........',
        '..............nnn...nn...........',
        '.............nnn....nnn..........',
        '.............nn......nn..........',
        '............nnn......nnn.........',
        '............nn.......nnn.........',
        '...........nnn........nn.........',
        '...........nn.........nnn........',
        '..........nnn.........rrrrmr.....',
        '......rrrrrrm.......rrrrrrrmm....',
        '.....rrrrrrrrmm....rrrrrrrrrmm...',
        '....rrrrrrrrrmmm..rrwwwrrrrrrmm..',
        '...rrwwwwrrrrrmm..rrwwwwrrrrrmm..',
        '...rrwwwwrrrrrmmmrrrrwwrrrrrrmmm.',
        '..rrrrrrrrrrrrmmmrrrrrrrrrrrrmmm.',
        '..rrrrrrrrrrrrmmmrrrrrrrrrrrrmmm.',
        '..rrrrrrrrrrrrmmmmrrrrrrrrrrmmmm.',
        '..mrrrrrrrrrrmmmmmrrrrrrrrrrmmmm.',
        '...mrrrrrrrrmmmmm.mrrrrrrrmmmmm..',
        '...mmrrrrrrmmmmm..mmmmrrmmmmmmm..',
        '....mmmmmmmmmmm....mmmmmmmmmmm...',
        '.....mmmmmmmmmm.....mmmmmmmmm....',
        '......mmmmmmm..........mmm.......',
        '.................................'
      ],
      tray: { w: 8, cells:
        'r12 m10 m7 r12 m5 d13 r6 r6 ' +
        'g7 r10 r11 m6 r8 r11 g13 r5 ' +
        'r8 m10 r8 n13 m10 r12 r11 r9 ' +
        'n6 m11 r11 m6 w7 m13 n9 d7 ' +
        'r12 g6 r9 m9 r7 m7 g12 r4 ' +
        '- n7 g8 r5 n16 m6 m12 - ' +
        '- - w10 r10 r9 n7 - - ' +
        '- - - m11 m11 - - -' },
      line: [0,5,1,6,13,21,8,4,2,3,10,11,9,20,14,28,18,22,19,7,27,35,34,26,30,36,31,12,25,17,16,29,38,15,46,24,43,37,44,52,53,23,60,39,45,59,33,42,51,50,41,32] },
    { id: 4, world: 1, name: 'Melon', slots: 3,
      tip: 'Layers: rind, pith, flesh, seeds. Dig down for the colour you need next.',
      pal: { d: ['#2f6a36', 'Leaf'], g: ['#6bbf45', 'Green'], w: ['#f8ecd0', 'Cream'], r: ['#d8413a', 'Red'], p: ['#f28cb4', 'Pink'], n: ['#7b4a26', 'Brown'] },
      rows: [
        'dgwrpppppppppppppppppppppppppppppppprwgd',
        'dgwrrrnrrrrrrrrrrrrnnrrrrrrrrrrrrnrrrwgd',
        'dgwwrrnrnnrrrrnnrrrnnrrrnnrrrrnnrnrrwwgd',
        'dgwwrrrrnnrrrrnnrrrnnrrrnnrrrrnnrrrrwwgd',
        'dggwrrrrnnrrrrrrrrrnnrrrrrrrrrnnrrrrwggd',
        'ddgwrrrrrrrrrrrrrrrnnrrrrrrrrrrrrrrrwgdd',
        '.dgwrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrwgd.',
        '.dgwwrrrrrrnnrrrrrrrrrrrrrrnnrrrrrrwwgd.',
        '.ddgwrrrrrrnnrrrrnnrrrnnrrrnnrrrrrrwgdd.',
        '.ddgwrrrrrrrrrrrrnnrrrnnrrrrrrrrrrrwgdd.',
        '..dggwrrrrrrrrrrrnnrrrrrrrrrrrrrrrwggd..',
        '..ddgwrrrrrrrrrrrrrrrrrrrrrrrrrrrrwgdd..',
        '...dggwrrrrrrrrnnrrrrrrrrrrrrrrrrwggd...',
        '...ddgwwrrrrrrrnnrrrnnrrrrrrrrrrwwgdd...',
        '....dggwwrrrrrrnnrrrnnrrrrrrrrrwwggd....',
        '....ddggwwrrrrrrrrrrrrrrrrrrrrwwggdd....',
        '.....ddggwwrrrrrrrrrrrrrrrrrrwwggdd.....',
        '......ddggwwrrrrrrrrrrrrrrrrwwggdd......',
        '.......ddggwwwrrrrrrrrrrrrwwwggdd.......',
        '........ddgggwwwrrrrrrrrwwwgggdd........',
        '.........dddgggwwwwwwwwwwgggddd.........',
        '..........ddddggggggggggggdddd..........',
        '............dddddggggggddddd............',
        '...............dddddddddd...............',
        '........................................'
      ],
      tray: { w: 8, cells:
        'r15 g20 r11 n17 r14 r10 r14 r12 ' +
        'r7 r16 r12 r18 p9 r11 r20 r17 ' +
        'p8 w18 d22 g11 r14 r6 n13 g9 ' +
        'p15 g13 r17 r20 r11 r18 r9 r16 ' +
        'r7 r12 g19 d8 w12 r13 n17 d20 ' +
        'w9 d8 r19 n15 d12 r18 w17 r17 ' +
        'r16 w18 - - - - r8 r17 ' +
        'd12 g12 - - - - r11 d12' },
      line: [6,3,11,0,8,10,16,19,4,2,20,1,18,5,7,27,24,13,9,35,12,34,14,33,15,36,44,22,17,41,49,57,23,43,28,32,31,37,25,48,29,56,45,42,26,46,54,38,30,55,62,40,63,47,21,39] },
    { id: 5, world: 1, name: 'Big toadstool', slots: 3,
      tip: 'Top-row tiles tempt you. A tile that waits holds its slot.',
      pal: { r: ['#d8413a', 'Red'], k: ['#2e2a33', 'Ink'], w: ['#f8ecd0', 'Cream'], m: ['#7a1f3a', 'Plum'], n: ['#7b4a26', 'Brown'], y: ['#f7cc2a', 'Yellow'], s: ['#9fd6ee', 'Sky'], g: ['#6bbf45', 'Green'], d: ['#2f6a36', 'Leaf'] },
      rows: [
        '.......................................',
        '.......................................',
        '.............rrrrrrrrrrrrk.............',
        '...........rrrrrrrrrrrrrrrrk...........',
        '.........rrrwwrrrwwwwrrrrwwrrk.........',
        '.......rrrrrwwwrwwwwwwrrrwwrrrrk.......',
        '......rrrrrrrrrrwwwwwwrrrwwrrrrrk......',
        '.....rrrrrrrrrrrwwwwwwrrrrrrrrrrrk.....',
        '....rrrrrrrrrrrrwwwwwwrrrrrrrrrrrrk....',
        '...rrrrrrrrrrrrrrwwwwrrrrrrwwwrrrrrk...',
        '...rrrrwwwwrrrrrrrrrrrrrrrwwwwwrrrrk...',
        '..rrrrrwwwwwrrrrrrrrrrrrrrwwwwwwrrrrk..',
        '..rrrrwwwwwwrrrrrrrrrrrrrrwwwwwwrrrrk..',
        '.rrrrrrwwwwwrrrrrrrrrrrrrrwwwwwrrrrrrk.',
        '.rrrrrrwwwwrrrrrrrrrrrrrrrrwwwrrrrrrrk.',
        '.rrrrrrrrrrrwwwrrrrrrrrwwrrrrrrrrwwrrk.',
        '.rrrwwwrrrrrwmmnmmnmmnmmnmrrrrrrrwwrrrk',
        'rrrrwmnmmnmmnmmnmmnmmnmmnmmnmmnmmnwrrrk',
        'rrmnmmnmmnmmnmmnmmnmmnmmnmmnmmnmmnmmnrk',
        '..mnmmnmmnmmnmmnmmnmmnmmnmmnmmnmmnmmn..',
        '......nmmnmmnmmnmmnmmnmmnmmnmmnmm......',
        '...............yyyyyyyyy...............',
        '...............yyyyyyyyyy..............',
        '..............yyyyyyyyyyy..............',
        '..............yyyyyyyyyyy..............',
        '.............sssssssssssss.............',
        '.............sssssssssssss.............',
        '..............yyyyyyyyyyy..............',
        '..............yyyyyyyyyyy..............',
        'g...g...g.....yyyyyyyyyyg...g...g...g..',
        'd.d.d.d.d.d.d.dydydydydyd.d.d.d.d.d.d.d',
        '.d...d...d...dyyydyyydyyyd...d...d...d.',
        '...d....d....dyyyydyyyydyy..d....d....d',
        '.............yyyyyyyyyyyyy.............',
        '.......................................',
        'ggggggggggggggggggggggggggggggggggggggg',
        'ggggggggggggggggggggggggggggggggggggggg',
        'ggggggggggggggggggggggggggggggggggggggg',
        'ggggggggggggggggggggggggggggggggggggggg'
      ],
      tray: { w: 8, cells:
        'r24 - m17 w16 - y20 - m23 ' +
        'r15 s13 d17 r12 m15 g12 r15 d21 ' +
        'w9 r9 s13 m13 m15 g26 m9 w17 ' +
        'r15 g20 y11 w17 r12 g11 r12 y19 ' +
        'y13 g12 n11 r11 w18 w19 g18 r10 ' +
        'w14 r10 r26 y13 r11 y19 y15 r12 ' +
        'r21 k17 n19 r24 r12 g13 r10 r16 ' +
        '- g11 r22 r23 n17 g13 g27 -' },
      line: [5,7,15,23,31,39,0,30,47,22,55,14,54,62,61,60,59,13,58,57,29,37,52,21,49,53,12,51,11,43,48,20,40,50,46,45,41,44,33,35,2,42,38,27,36,32,34,26,28,19,25,24,18,16,17,9,8,3,10] },
    { id: 6, world: 1, name: 'Basket', slots: 4,
      tip: 'Ink walls everything in. Ink goes first.',
      pal: { k: ['#2e2a33', 'Ink'], n: ['#7b4a26', 'Brown'], w: ['#f8ecd0', 'Cream'], r: ['#d8413a', 'Red'], m: ['#7a1f3a', 'Plum'], y: ['#f7cc2a', 'Yellow'], v: ['#9157c2', 'Purple'], o: ['#ef8a26', 'Orange'], b: ['#3f74c9', 'Blue'] },
      rows: [
        '........................................',
        '........................................',
        '..............kkkkkkkkkkkk..............',
        '..........kkkkknnnnnnnnnnkkkkk..........',
        '........kkknnnnnnnnnnnnnnnnnnkkk........',
        '.......kknnnnnnnkkkkkkkknnnnnnnkk.......',
        '.....kkknnnnnkkkk......kkkknnnnnkkk.....',
        '....kknnnnkkkkkkkkkk......kkkknnnnkk....',
        '...kknnnnkkkkkwwwwwk.........kknnnnkk...',
        '..kknnnnkkkkkkwwwwwk..........kknnnnkk..',
        '..knnnnkkkrrkrmkkkkk.kkkk.....kkknnnnk..',
        '.kknnnkkkrrrrrrmkkkkkkyykkkkkkkvkknnnkk.',
        '.knnnkkkrrrrrrrrmkyyyyyyyyyykkvvvvvvnnk.',
        'kknnkkkrrrrrrrrrryyywyywyywyykvvvvvvnnkk',
        'knnnk.krrrrrrrrryyyywyywyywyyykvvvvvnnnk',
        'knnnk.krrrrrrrrryyyywyywyywyyyvvvvvvvnnk',
        'knnkk.krrrrrrrrryyyywyywyywyyyvvvvvvvvnk',
        'knnk..kmrrrrrrrroyyywyywyywyyovvvvvvvnnk',
        'nnnkkkkkrrrrrrrrmoyyyyyyyyyyokvvvvvvknnn',
        'kkkkwwbbwwbbwwbbmkooooyyooookkvvvvvvkkkk',
        'kmmmbbwwbbwwbbwwmmmmmmmmmmmmmmmmmmmmmmmk',
        'kmmmbbwwbbwwbbwmmmmmmmmmmmmmmmmmmmmmmmmk',
        'kkknowbbwwbbwwbnoonnoonnoonnoonnoonnokkk',
        '..knowbbwwbbwwbnoonnoonnoonnoonnoonnok..',
        '..konbwwbbwwbbwonnoonnoonnoonnoonnoonk..',
        '..konnwwbbwwbbwonnoonnoonnoonnoonnoonk..',
        '..kkoobbwwbbwwnnoonnoonnoonnoonnoonnkk..',
        '...koobbwwbbwwnnoonnoonnoonnoonnoonnk...',
        '...knnowbbwwbboonnoonnoonnoonnoonnook...',
        '...knnowbbwwbboonnoonnoonnoonnoonnook...',
        '...koonbwwbbwonnoonnoonnoonnoonnoonnk...',
        '...koonnwwbbwonnoonnoonnoonnoonnoonnk...',
        '...kknoonnoonnoonnoonnoonnoonnoonnokk...',
        '....knoonnoonnoonnoonnoonnoonnoonnok....',
        '....konnoonnoonnoonnoonnoonnoonnoonk....',
        '....konnoonnoonnoonnoonnoonnoonnoonk....',
        '....knoonnoonnoonnoonnoonnoonnoonnok....',
        '....kkoonnoonnoonnoonnoonnoonnoonnkk....',
        '.....kmmmmmmmmmmmmmmmmmmmmmmmmmmmmk.....',
        '.....kmmmmmmmmmmmmmmmmmmmmmmmmmmmmk.....'
      ],
      tray: { w: 8, cells:
        'r32 o23 n31 - - n13 k30 w17 ' +
        'r23 o20 m14 o26 n17 w27 n30 n30 ' +
        'b11 n17 o28 m12 y22 y35 m33 m32 ' +
        'o24 w16 n18 y18 o25 n14 n33 n16 ' +
        'k18 m24 w22 n12 k27 n18 k32 v24 ' +
        'v28 b23 n35 o24 k15 n26 n26 k11 ' +
        '- k16 o14 o17 o24 k13 k15 - ' +
        '- - r15 b24 k29 k33 - -' },
      line: [6,14,5,22,23,31,39,2,47,46,54,53,13,1,61,60,59,58,38,52,45,50,49,51,44,37,43,41,15,40,42,35,36,33,34,32,30,27,28,29,26,25,24,19,0,21,20,17,16,18,11,9,10,8,12,7] },
    { id: 7, world: 2, name: 'Cupcake', slots: 3,
      tip: 'A bigger tray. Look down the grid before you tap.',
      pal: { d: ['#2f6a36', 'Leaf'], m: ['#7a1f3a', 'Plum'], p: ['#f28cb4', 'Pink'], r: ['#d8413a', 'Red'], w: ['#f8ecd0', 'Cream'], b: ['#3f74c9', 'Blue'], o: ['#ef8a26', 'Orange'], y: ['#f7cc2a', 'Yellow'] },
      rows: [
        '......................dd...............',
        '...................m.ddd...............',
        '.................mmmmmd................',
        '.................mmmmm.................',
        '................pmmmmmpp...............',
        '..............pppmmmmmppp..............',
        '..............ppppmmmpppp..............',
        '..............ppppppppppp..............',
        '...........ppppppppppppppppp...........',
        '..........ppppppppppppppppppp..........',
        '.........ppppppppppppppppppppp.........',
        '.........rppppwwppppppbbbppppr.........',
        '..........ppppppwpppppppppppp..........',
        '........pppppppppppwwpppppppppp........',
        '......ppppppppppppwpppppppppbpppp......',
        '......ppppppppppppppppppppbbpppppp.....',
        '.....rppppbbbppppppppppppppppppppr.....',
        '......ppppppppppppwwppppppppppppp......',
        '......pppppppppppppwwpppppppppppp......',
        '....ppppppppppppppppppppppppppppppp....',
        '...pppppbbpppppppppppppppppppwwppppp...',
        '..pppppppppppppppppppppbbpppppppppppp..',
        '..rpppppppppppwwppppppppppppppppppppr..',
        '...rrppbbppppppwpppppppppppppppwwprr...',
        '.....rrpbppppppppppppppppppppppprr.....',
        '.....oyrrrrrrppppppppppppprrrrrroy.....',
        '......yooyooyrrrrrrrrrrrrroyooyoo......',
        '......yooyooyooyooyooyooyooyooyoo......',
        '......yooyooyooyooyooyooyooyooyoo......',
        '......yooyooyooyooyooyooyooyooyoo......',
        '......yooyooyooyooyooyooyooyooyoo......',
        '.......ooyooyooyooyooyooyooyooyo.......',
        '.......ooyooyooyooyooyooyooyooyo.......',
        '.......ooyooyooyooyooyooyooyooyo.......',
        '.......ooyooyooyooyooyooyooyooyo.......',
        '........oyooyooyooyooyooyooyooyo.......',
        '........oyooyooyooyooyooyooyooy........',
        '........oyooyooyooyooyooyooyooy........',
        '........oyooyooyooyooyooyooyooy........',
        '........oyooyooyooyooyooyooyooy........',
        '.........yooyooyooyooyooyooyooy........'
      ],
      tray: { w: 9, cells:
        'o15 o8 p16 b16 p14 y12 p13 p17 o15 ' +
        'o10 p7 w17 p10 o9 p7 p13 y18 p14 ' +
        'p16 p13 y12 p7 o18 r10 p7 y14 o14 ' +
        'p12 p13 d6 p8 p11 o8 p10 r17 p17 ' +
        'p9 o10 o16 y12 p8 y8 o8 p17 r12 ' +
        'o9 m7 p14 p9 o10 y12 p11 o15 p12 ' +
        'o8 o16 p14 o10 y11 p16 p17 o13 o14 ' +
        '- m17 p10 p6 p14 p17 y16 y8 - ' +
        '- - p8 p12 o15 p17 p12 - -' },
      line: [5,6,1,10,7,14,0,19,20,9,21,16,30,25,28,29,3,34,13,26,2,39,27,37,46,8,48,55,35,38,40,31,23,36,11,17,49,33,54,57,58,4,47,50,32,15,22,41,42,67,51,43,60,64,65,59,69,66,70,24,56,61,44,75,18,74,53,78,77,76,62,68,45,52,12] },
    { id: 8, world: 2, name: 'Lemonade', slots: 3,
      tip: 'Rocks never move. Dig around them.',
      pal: { w: ['#f8ecd0', 'Cream'], b: ['#3f74c9', 'Blue'], y: ['#f7cc2a', 'Yellow'], g: ['#6bbf45', 'Green'], s: ['#9fd6ee', 'Sky'], v: ['#9157c2', 'Purple'], p: ['#f28cb4', 'Pink'], r: ['#d8413a', 'Red'], o: ['#ef8a26', 'Orange'] },
      rows: [
        '................ww..........',
        '................bb..........',
        '...............bbb..yyy.....',
        '...............ww.yyyggyy...',
        '..............bbb.ygggggy...',
        '..............bb.ygggygygy..',
        '.............www.ygyyyyggy..',
        '.....swwwwwwwbbwwyggyyyygy..',
        '.....swwwwwwbbbwwygygygggy..',
        '.....swwwwwwwwwwwwygggggy...',
        '.....swwwwwbbbwwwwyyggyyy...',
        '.....svvvvvvvvvvvvvvyyy.....',
        '.....spppppppppppppprrs.....',
        '.....sppppppoppppppprrs.....',
        '.....spppooooppppppprrs.....',
        '.....spppooooppppppprrs.....',
        '.....sppppoooopppppprrs.....',
        '.....swpppooppppppprrws.....',
        '.....swppppppppppoprrws.....',
        '.....swpppppppooooprrws.....',
        '......sppppppppoooprrs......',
        '......sppppwwppoooorrs......',
        '......sppppppppoppprrs......',
        '......spppppppppppprrs......',
        '......sppwwpppppppprrs......',
        '......sppwwpppppwpprrs......',
        '......spppppppppppprrs......',
        '......spppppwwpppwwrrs......',
        '......spppppwwpppwwrrs......',
        '......spppppppppppprrs......',
        '......spppppppppppprrs......',
        '......ssssssssssssssss......',
        '......ssssssssssssssss......',
        '............................'
      ],
      tray: { w: 9, cells:
        's8 p6 p5 o9 p7 b8 w7 o4 p10 ' +
        'p5 # r9 s10 g8 w4 p7 p5 p8 ' +
        's8 s6 p6 r5 w8 w7 p4 p6 g6 ' +
        's5 s5 p9 y7 y6 # p9 y8 p9 ' +
        'p9 p3 p10 p6 g5 p9 b5 g5 s8 ' +
        'p6 w8 r7 p5 s4 o7 g6 w9 b5 ' +
        '# w5 w5 s6 p3 w7 # y3 p9 ' +
        '# p8 y9 r5 r5 p8 p4 p9 y7 ' +
        'v8 r7 p4 w6 v6 o8 s8 p6 s7' },
      line: [0,6,5,1,9,18,2,4,14,15,27,8,36,37,3,16,46,55,64,38,7,24,65,25,29,66,73,72,26,17,67,30,34,76,75,74,77,39,78,47,56,35,58,79,80,71,33,42,20,43,70,11,57,40,69,31,61,62,49,68,59,50,53,51,21,28,48,45,44,23,13,19,22,41,52,12] },
    { id: 9, world: 2, name: 'Strawberry', slots: 3,
      tip: 'Rocks wall paths in the tray. Plan which tile opens next.',
      pal: { d: ['#2f6a36', 'Leaf'], g: ['#6bbf45', 'Green'], r: ['#d8413a', 'Red'], m: ['#7a1f3a', 'Plum'], p: ['#f28cb4', 'Pink'], y: ['#f7cc2a', 'Yellow'] },
      rows: [
        '...............dd...........',
        '..............dd............',
        '..............dd............',
        '..............dd............',
        '..............dd............',
        '..............dd............',
        '..........gggddggg..........',
        '.....rrggggggddggggggrr.....',
        '....rggggggggddggggggggm....',
        '...rggggggggggggggggggggm...',
        '...rrggggggggggggggggggrm...',
        '..rrrrrrggggrggrggggrrrrrm..',
        '..rrrrrppprrrggrrrrrrrrrrm..',
        '.rrryrrpyprryrrryrrryrrrymm.',
        '.rrrrrrppprrrrrrrrrrrrrrrmm.',
        '.rrrrrrppprrrrrrrrrrrrrrrmm.',
        '.ryrrryrpryrrryrrryrrryrrmy.',
        '.rrrrrrrrrrrrrrrrrrrrrrrmmm.',
        '..rrrrrrrrrrrrrrrrrrrrrrmm..',
        '..rryrrryrrryrrryrrryrrmym..',
        '...rrrrrrrrrrrrrrrrrrrmmm...',
        '...rrrrrrrrrrrrrrrrrrrmmm...',
        '....rryrrryrrryrrryrrmym....',
        '.....rrrrrrrrrrrrrrrmmm.....',
        '......rrrrrrrrrrrrrmmm......',
        '.......ryrrryrrrymmmy.......',
        '........rrrrrrrrmmmm........',
        '.........rrrrrrmmmm.........',
        '..........yrrrymmm..........',
        '............rmmm............',
        '.............mm.............',
        '............................'
      ],
      tray: { w: 9, cells:
        'm5 p7 y9 r8 p5 r5 r6 m5 r4 ' +
        'r7 r8 g6 r8 g6 r5 y5 r7 # ' +
        '# g12 r7 r11 r5 r8 y5 r10 r5 ' +
        'r9 g6 # r7 r7 g5 r8 # r10 ' +
        'r8 m6 m12 r11 m7 # # y11 r5 ' +
        'r8 r6 r11 r10 r9 g7 r5 r11 r4 ' +
        '- g9 m12 m5 r4 r10 g11 d10 - ' +
        '- - g6 d8 r10 g5 r11 - - ' +
        '- - - r7 g11 r5 - - -' },
      line: [8,6,3,7,15,24,33,0,9,32,10,31,19,40,20,49,58,67,48,76,5,75,2,77,59,23,68,69,66,60,65,56,57,61,25,14,47,1,55,51,52,38,30,21,43,22,4,13,37,46,45,44,26,11,39,28,16,12,53,36,50,35,27] },
    { id: 10, world: 2, name: 'Sandwich', slots: 3,
      tip: 'A ? tile shows its colour once it opens.',
      pal: { o: ['#ef8a26', 'Orange'], y: ['#f7cc2a', 'Yellow'], w: ['#f8ecd0', 'Cream'], g: ['#6bbf45', 'Green'], d: ['#2f6a36', 'Leaf'], r: ['#d8413a', 'Red'] },
      rows: [
        '..............oooo..............',
        '.........oooooyyyyooooo.........',
        '......oooyyywwyyyywwyyyooo......',
        '....ooyyyyyyyyyyyyyyyyyyyyoo....',
        '...oyyyyyyyyyyyyyyyyyyywwyyyo...',
        '..oyyyyyyyyyyyywwyyyyyyyyyyyyo..',
        '..oyyyyyyywyyyyyyyyyywyyyyyyyo..',
        '.oyyyyyyyyyyyyyyyyyyyyyyyyyyyyo.',
        '.oyyyyyyyyyyyyyyyyyyyyyyyyyyyyo.',
        '.oyyyyyyyyyyyyyyyyyyyyyyyyyyyyo.',
        '.gggggggggggggggggggggggggggggg.',
        '.gdddgggdddggdddgggdddgggdddggd.',
        '.d.rrdddrrrddrrrdddrrrdddrrrdd..',
        '...rrrrrrrrrrrrrrrrrrrrrrrrrr...',
        '.wwwwwwwwwwwwwwwwwwwwwwwwwwwwww.',
        '.wwwwwwwwwwwwwwwwwwwwwwwwwwwwww.',
        '..owwwyyyywwwyyyywwwyyyywwwyyo..',
        '.oyywyyyyyywyyyyyywyyyyyywyyyyo.',
        '.oyyyyyyyyyyyyyyyyyyyyyyyyyyyyo.',
        '..oyyyyyyyyyyyyyyyyyyyyyyyyyyo..',
        '..oooooooooooooooooooooooooooo..',
        '................................'
      ],
      tray: { w: 9, cells:
        'y11 r9 y11 r4 y11 y8 r9 y13 o6 ' +
        'y7 o5 # # y11 w8 y10 y5 w6 ' +
        'y12 d7 d7 r10 y5 w9 y4 # d11 ' +
        'w13 w5 y9 y7 y6 d5 y10 y11 y4 ' +
        'y7? g10 w5? y8? y8 y7? y11 y4 # ' +
        'y11 y11? y11 w6 - o12 y5 w12 o12 ' +
        '- - y7 o10 - o6 w14? - - ' +
        'g5 r8 g9 - - - g10 y9 y7 ' +
        'y11 w8 g10 - - - o11? o10 y8?' },
      line: [8,17,26,35,5,34,43,52,51,60,69,78,79,80,42,71,50,70,59,53,41,40,39,48,57,56,65,74,73,38,4,6,72,63,64,47,46,45,29,37,36,33,31,30,32,27,28,23,22,20,24,21,18,19,9,15,16,13,14,10,2,0,3,1,7] },
    { id: 11, world: 2, name: 'Hot dog', slots: 2,
      tip: 'Mystery and rocks. Keep a slot free for a surprise.',
      pal: { w: ['#f8ecd0', 'Cream'], m: ['#7a1f3a', 'Plum'], r: ['#d8413a', 'Red'], y: ['#f7cc2a', 'Yellow'], p: ['#f28cb4', 'Pink'], n: ['#7b4a26', 'Brown'], o: ['#ef8a26', 'Orange'] },
      rows: [
        '........................................',
        '........................................',
        '........................................',
        '........................................',
        '........................................',
        '........................................',
        '...........wwwwwwwwwwwwwwwwww...........',
        '.......wwwwwwwwwwwwwwwwwwwwwwwwww.......',
        '.....wwwwwwwwwwwwwwwwwwwwwwwwwwwwww.....',
        '.mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm.',
        'mrrryypppyypppyypppyypppyypppyypppyyrrrm',
        'rrrrryyryyyyryyyyryyyyryyyyryyyyryyrrrrr',
        'rrrrrryyyrryyyrryyyrryyyrryyyrryyyrrrrrr',
        'rrrrrrryrrrryrrrryrrrryrrrryrrrryrrrrrrr',
        'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
        'rwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwr',
        '.nnoooooooooooooooooooooooooooooooooonn.',
        '..nnnowwwwwwooooooooooooooooooooooonnn..',
        '....nnnnwwoooooooooooooooooooooonnnn....',
        '......nnnnnnoooooooooooooooonnnnnn......',
        '.........nnnnnnnnnnnnnnnnnnnnnn.........',
        '...............nnnnnnnnnn...............',
        '........................................',
        '........................................',
        '........................................',
        '........................................'
      ],
      tray: { w: 9, cells:
        'w6 r9 n6 o7 w10 n5 w9 o6 p5 ' +
        'n6? # o7 y7 m10 r4 p5 r6 w9 ' +
        'w8? y9 # n12 # o10 # o9 w5 ' +
        '- w10 w8 w4 w7 w10 p8 n5 - ' +
        '- o7? m7? r5 w6 y7 y8? r5 - ' +
        '- o6 w7? r10 o6 w7? r8 r9 - ' +
        'r10 r9 y8? w9 y9? y6 m9 w7 m8 ' +
        'n9? w8 n10 o10 # w6? w11 m6 w8 ' +
        'o5 y8 r5? o8 - w5 o6 n9 o9' },
      line: [2,0,5,11,14,23,32,7,41,13,50,16,59,12,1,17,8,9,60,69,78,70,68,40,33,18,4,25,77,19,71,80,79,62,6,42,58,49,61,57,56,48,21,26,47,66,75,74,39,73,3,72,52,43,63,55,30,34,65,38,51,64,28,54,15,46,29,31,37] },
    { id: 12, world: 2, name: 'Kite', slots: 3,
      tip: 'Ice thaws once 2 tiles next to it are taken.',
      pal: { k: ['#2e2a33', 'Ink'], n: ['#7b4a26', 'Brown'], r: ['#d8413a', 'Red'], y: ['#f7cc2a', 'Yellow'], w: ['#f8ecd0', 'Cream'], b: ['#3f74c9', 'Blue'], g: ['#6bbf45', 'Green'], v: ['#9157c2', 'Purple'] },
      rows: [
        '..................................',
        '................kk................',
        '..............kknnkk..............',
        '.............krrnnyyk.............',
        '............krrrnnyyyk............',
        '...........krrrrnnyyyyk...........',
        '.........kkrrrrrnnyyyyykk.........',
        '........krrrrrrrnnyyyyyyyk........',
        '.......kwwwwrrrrnnyyyywwwwk.......',
        '.....kkrwwwwrrrrnnyyyywwwwykk.....',
        '....krrrrrrrrrrrnnyyyyyyyyyyyk....',
        '...krrrrrrrrrrrrnnyyyyyyyyyyyyk...',
        '..krrrrrrrrrrrrrnnyyyyyyyyyyyyyk..',
        'kknnnnnnnnnnnnnnnnnnnnnnnnnnnnnnkk',
        '.kbbbbbbbbbbbbbbnnggggggggggggggk.',
        '..kbbbbbbbbbbbbbnngggggggggggggk..',
        '...kkbbbbbbbbbbbnngggggggggggkk...',
        '.....kbbbbbbbbbbnnggggggggggk.....',
        '......kbbbbbbbbbnngggggggggk......',
        '.......kbbbbbbbbnnggggggggk.......',
        '........kbbbbbbbnngggggggk........',
        '.........kbbbbbbnnggggggk.........',
        '..........kbbbbbnngggggk..........',
        '...........kbbbbnnggggk...........',
        '............kbbbnngggk............',
        '.............kbbnnggk.............',
        '..............kbnngk..............',
        '...............knnk...............',
        '................kk................',
        '................nn................',
        '............vv.nnvv...............',
        '............vvv.vvv...............',
        '............v.nn.vv...............',
        '.............v.nn.................',
        '.............vv..nvv..............',
        '.............vvvnvvv..............',
        '.............v.nn..v..............',
        '..........vv.nvv..................',
        '..........vvvnvv..................',
        '..........vn......................'
      ],
      tray: { w: 9, cells:
        'b8 - r7 n6 - b7 r10 - k9 ' +
        'k9 y13 v9 v7 g8 # r11 n9 n8 ' +
        'r7 y10 b5 b4 w9 g7 g4 b9 # ' +
        'k10 y9 g8 v4 n8 y8 k6 b7 r4 ' +
        'g6 r6 g10 n8 n6 n6 r5* g7 y5 ' +
        'y4 b12 n6 b12 r9 v6 k10 g6 k4* ' +
        'g5 b5 y5 y4 n8 b7* n9* n7 w7* ' +
        'r7 y8 g5 # # k4 g5 n6 g12 ' +
        '- k9 b12 n8 v10 k5 b5 g10 -' },
      line: [8,17,16,0,25,34,43,52,61,70,51,79,60,78,77,68,76,75,69,50,74,73,65,42,33,2,35,59,56,44,53,64,63,71,62,11,49,57,54,45,58,55,47,46,24,15,48,36,41,6,37,27,38,5,39,40,32,30,12,28,29,31,20,13,21,9,18,19,22,23,10,3] },
    { id: 13, world: 3, name: 'Donut', slots: 4,
      tip: 'The jam sits in the hole. Open the dough first.',
      pal: { o: ['#ef8a26', 'Orange'], p: ['#f28cb4', 'Pink'], w: ['#f8ecd0', 'Cream'], b: ['#3f74c9', 'Blue'], n: ['#7b4a26', 'Brown'], y: ['#f7cc2a', 'Yellow'], r: ['#d8413a', 'Red'], m: ['#7a1f3a', 'Plum'] },
      rows: [
        '..................oooo..................',
        '..............oooooooooooo..............',
        '...........ooooooooppoooooooo...........',
        '.........ooooooooppppppoooooooo.........',
        '........ooooooooppppppppoooooooo........',
        '.......oooooooopppppppwwpoooooooo.......',
        '......ooooooobbbpppppwpppppooooooo......',
        '.....oooppppbppbppppwpppppppppppooo.....',
        '....oopppppppppppppppppppbbpppppppoo....',
        '...oooppppppppppppppppppbbbppppppponn...',
        '...ooppppppwwpppppyypppppppppypppppnn...',
        '..ooopppppppppppppppppppppppppppppponn..',
        '..oooppppppppppppppoopppppppppwwppponn..',
        '..oooppppyyyppppoooooooopppppppppppoon..',
        '.ooooppppyppyppoooorroooopppppwppppoonn.',
        '.oooopppppppppooorrrrrrooopppppwpppoonn.',
        '.ooooppbbbpppooormmrrrrroooppppppppoonn.',
        '.ooooppbppppooormmmmrrrrrooopppbbppooon.',
        'ooooopppbpppooorrmmrrrrrrooopppppppooonn',
        'ooooppppppppporrrrrrrrrrrroppppppyppoonn',
        'ooopppwpppppporrrrrrrrrrrroppppppyppponn',
        'oooppppppppppoorrrrrrrrrroopppppppypponn',
        '.ooppppppppppoorrrrrrrrrroopppppppyppon.',
        '.oopppyppppppooorrrrrrrrooopwwwppppppnn.',
        '.ooppyppypppppooorrrrrroooppppwppppppnn.',
        '.ooppppypppbbppoooorrooooppppwpppppppnn.',
        '..oopppppppppppoooooooooopppppppppppon..',
        '..ooooppppppppppppppppppppppppppppoonn..',
        '..oooooppppppppppppppppppyyypbbppooonn..',
        '...ooooopbppppppppppppppppppppppooonn...',
        '...oooooopppppppyppppppwpppppppooonnn...',
        '....oooooppwwpppyppppppwpyyypppooonn....',
        '.....ooooopppyypppppppwpppppppooonn.....',
        '......ooooppppyppppbppwpppppppoonn......',
        '.......ooooppppppppbppppppppponnn.......',
        '........onnpppppppoooopppppppnnn........',
        '.........nnnnoooooooooooooonnnn.........',
        '...........nnnnnnoooooonnnnnn...........',
        '..............nnnnnnnnnnnn..............',
        '..................nnnn..................'
      ],
      tray: { w: 9, cells:
        'n19 w22 p13 p17 - p23 n11 o21 p10 ' +
        'p16 p21 o16 p19 o9 o9 p19 p14 p17 ' +
        'o19 n18 p19 p10 p13 o13 b24 o10 p15 ' +
        'p18 p10 p22 o23 o21 p11 n13 n12 y17 ' +
        'p21 o9 o23 m8 p19 p23 o20 p20 o23 ' +
        'p18 r16 y10 o22 o17 r11 o25 o16 p11 ' +
        'p22 o18 o10 p23 p16 p9 r26 p13 r23 ' +
        '- r12 p9 o11 n18 p24 p9 p16 - ' +
        '- - p9 o14 p24 p12 p14 - -' },
      line: [6,7,16,0,15,2,25,8,5,17,34,3,11,35,1,12,26,14,13,43,20,33,22,19,21,52,23,28,31,53,42,37,61,18,40,70,24,29,27,62,41,60,46,45,38,54,49,47,9,50,44,48,10,59,57,66,56,65,67,75,76,51,58,68,32,77,64,55,39,74,36,78,30,69] },
    { id: 14, world: 3, name: 'Pear', slots: 3,
      tip: 'A lock opens once the tile with its key has left the tray.',
      pal: { m: ['#7a1f3a', 'Plum'], g: ['#6bbf45', 'Green'], d: ['#2f6a36', 'Leaf'], y: ['#f7cc2a', 'Yellow'], n: ['#7b4a26', 'Brown'], w: ['#f8ecd0', 'Cream'], o: ['#ef8a26', 'Orange'] },
      rows: [
        '..............................',
        '...............mm...gggg......',
        '...............mm.gggggggg....',
        '...............mmgggggddd.....',
        '...............mgddddddd......',
        '...............mm.ddddd.......',
        '...............m..............',
        '..............mm..............',
        '............yymmyy............',
        '...........yyymmyyg...........',
        '..........yyyynyyyyg..........',
        '.........ywwyyyyyyygg.........',
        '.........wwwyyyyynygg.........',
        '.........wwwynyynyygg.........',
        '.........wwwyyyyyyyyg.........',
        '........yywnyyyyyyyygg........',
        '........yyynyyyyyyynyg........',
        '.......yyynyyyyyynyyygg.......',
        '.......yyyyyyyyyyyyynyg.......',
        '......yyyyyyyyyyyyyyyygg......',
        '......yyooooyyyyyyyyyyyg......',
        '.....yyooooooyyyyyynyyygg.....',
        '.....ynooooooyyyyyyyyyygg.....',
        '.....yooooooooyyyyyyyyygg.....',
        '.....yooooooooyyyyyynyyng.....',
        '.....yonooooonyyyyyyyyngg.....',
        '.....yyooooooyyyyynyyyygg.....',
        '.....yyooooooyyyyyyyyyyng.....',
        '.....yyyonooyyyyyyyyyyggg.....',
        '......yyyyyyyyyyyyyyyygg......',
        '......yyyyyyynynyyyyyngg......',
        '.......yyyyyyyyyyyynggg.......',
        '........yyyyyyyyyyyggg........',
        '.........gyyyyyyggggg.........',
        '..........gggggggggg..........',
        '.............gggg.............'
      ],
      tray: { w: 9, cells:
        'o5 d5 g8 y9 y7 y4 g8 y3 d10K1 ' +
        'm7 o8 n6 g3 o4 y7 g4L1 # y8 ' +
        'g5 o3 g9 n8 g7 y4 y3 y4 w4 ' +
        'y6 g7 y7 y4 m4 y5 y7 y6 y5 ' +
        'y6 n6 o6 g7 y8 w8 y5 n4 y8 ' +
        'y8 y5 o7 y7 o6 # y7 y7 y8 ' +
        'g3 y9 # y4 y7 y4 y4 y5 y3 ' +
        'y6 m5 y7 y6 o5 y9 g4 y7 y7 ' +
        'y7 o9 g6 g7 y5 y5 y5 y6 g3' },
      line: [3,12,0,4,13,6,22,5,31,11,2,9,20,14,7,40,32,18,49,58,21,67,76,77,59,78,23,79,41,75,30,29,74,8,66,70,80,73,72,65,68,71,27,38,15,63,37,60,64,69,54,55,62,57,19,17,26,61,53,51,28,42,48,25,43,34,52,36,46,39,45,47,44,35,33,24,10,1] },
    { id: 15, world: 3, name: 'Apple', slots: 3,
      tip: 'Two locks, two keys. Match the shapes.',
      pal: { k: ['#2e2a33', 'Ink'], g: ['#6bbf45', 'Green'], n: ['#7b4a26', 'Brown'], d: ['#2f6a36', 'Leaf'], p: ['#f28cb4', 'Pink'], r: ['#d8413a', 'Red'], m: ['#7a1f3a', 'Plum'], w: ['#f8ecd0', 'Cream'] },
      rows: [
        '...................kkkggkkkk....',
        '...............kkkkkgggggggk....',
        '...............knnkggggddddk....',
        '...............knnggddddggkk....',
        '...............knndddggggkk.....',
        '...............knnkkggggkk......',
        '...............knnkkkkkkk.......',
        '..............kknnk.............',
        '..............knnkk.............',
        '......kkkkkkkkknnkkkkkkkkk......',
        '....kkkpppppppknnkpppppppkkk....',
        '...kkppppprrrrrnnppprrrrrpmkk...',
        '..kkpppprrrrrrrrppprrrrrrrrmkk..',
        '.kkppprwwwrrrrrrrrrrrrrrrrrrmkk.',
        '.kppprrwwwrrrrrrrrrrrrrrrrrrmmk.',
        'kkpprrrwwwrrrrrrrrrrrrrrrrrrrmkk',
        'kppprrrwwwrrrrrrrrrrrrrrrrrrrmmk',
        'kpprrrrrwwrrrrrrrrrrrrrrrrrrrmmk',
        'kpprrrrrrrrrrrrrrrrrrrrrrrrrrmmk',
        'kpprrrrrrrrrrrrrrrrrrrrrrrrrrmmk',
        'kprrrrrrrrrrrrrrrrrrrrrrrrrrrmmk',
        'kprrrrrrrrrrrrrrrrrrrrrrrrrrmmmk',
        'kprrrrrrrrrrrrrrrrrrrrrrrrrrmmmk',
        'kpprrrrrrrrrrrrrrrrrrrrrrrrrmmmk',
        'kkprrrrrrrrrrrrrrrrrrrrrrrrmmmkk',
        '.kprrrrrrrrrrrrrrrrrrrrrrrmmmmk.',
        '.kkprrrrrrrrrrrrrrrrrrrrrmmmmkk.',
        '..kkrrrrrrrrrrrrrrrrrrrrmmmmkk..',
        '...kkrrrrrrrrrrrrrrrrrrmmmmkk...',
        '....kkmrrrrrrrrrrrrrrmmmmmkk....',
        '.....kkmmmrrmmmrrrmmmmmmmkk.....',
        '......kkkmmmmmmmmmmmmmmkkk......',
        '........kkkkkmkkkkmkkkkk........',
        '............kkk..kkk............'
      ],
      tray: { w: 9, cells:
        'r12 r10 p11 k6K1 k8 r14* r12 r10 k10 ' +
        'r9L1 r12 r9 p17* k12 r9 r9 m12 m6 ' +
        'n11L2 r12 m9 p8 m13 r8 g14 r9 r9 ' +
        'm12 r12 k14 m12* r5 r12 p6 w8 g11 ' +
        'r10 r11 n9 k13 r12 m6 r9 r6 r15 ' +
        'k9 k5 r11 m9 k14 w6 k11 r12 r12 ' +
        'r6K2 r10 r7 k13 r15 r12 k6 r12 r9 ' +
        '- r12 k11 r8 r13 d11 r12 r7 - ' +
        '- - k11 r13 p13 k10 r7 - -' },
      line: [8,4,13,3,0,6,22,5,7,31,9,10,21,40,15,30,49,58,67,76,14,66,59,23,75,77,78,12,74,17,19,39,69,65,11,32,57,70,33,68,64,61,60,56,62,55,51,46,16,54,50,1,38,45,48,26,41,47,28,53,18,29,52,44,2,42,43,36,37,24,27,35,20,25,34] },
    { id: 16, world: 3, name: 'Ladybug', slots: 2,
      tip: 'Linked tiles go together: one tap, two slots.',
      pal: { k: ['#2e2a33', 'Ink'], g: ['#6bbf45', 'Green'], d: ['#2f6a36', 'Leaf'], w: ['#f8ecd0', 'Cream'], r: ['#d8413a', 'Red'], p: ['#f28cb4', 'Pink'], m: ['#7a1f3a', 'Plum'] },
      rows: [
        '......................................',
        '.............kk........kk..........gg.',
        '..............k........k.ggdgggggggdd.',
        '...............k....ggkgggggdgggggdd..',
        '................kkkkkkgggggggdgggddd..',
        '..............gkkkkkkkkggggggdggdddd..',
        '............ggkkwwkkwwkkggggggdddddd..',
        '...........gggkkwwkkwwkkggggggdddddd..',
        '..........ggggkkkkkkkkkkgggggddddddd..',
        '.........gggggkrrrrrrrrkggggdddddddd..',
        '........gggggrrrrrrrrrrrrggddddddddd..',
        '.......gggggprrrrrrrrrrrrrdddddddddd..',
        '......gggggpppprrrrrrrrrrrrddddddddd..',
        '.....kkgggrpppprrrrrrrrrrrrrdddkkdd...',
        '.....gkkgrrrrkrrrrrrrrrrkrrrmdkkddd...',
        '.....gggrrrrkkkkrrrrrrkkkkrrrmddddd...',
        '....ggggrrrkkkkkrrrrrrkkkkkrrmddddd...',
        '....ggggrrrrkkkkrrrrrrkkkkrrrmddddd...',
        '....gggrrrrrkkkrrrrrrrrkkkrrrmmddd....',
        '....gggrrrrrrrrrrrrrrrrrrrrrrmmddd....',
        '...ggggrrrrrrrrrrrrrrrrrrrrrrmmddd....',
        '...ggkkrrrrrrrrrrrrrrrrrrrrrrmmkkd....',
        '...ggggrrrrkkkrrrrrrrrrrkkkrrmmdd.....',
        '...dgggrrrkkkkkrrrrrrrrkkkkkrmmdd.....',
        '...gdggrrrkkkkkrrrrrrrrkkkkkrmmd......',
        '..gggdgrrrkkkkkrrrrrrrrkkkkkmmmd......',
        '..ggggdgrrrkkkrrrrrrrrrrkkkrmmd.......',
        '..ggggdgrrrrrrrrrrrrrrrrrrrmmm........',
        '..ggggkkrrrrrrrrkrrrrkrrrrrmmmkk......',
        '..ggggkgdrrrrrrkkkrrkkkrrrmmm..k......',
        '..gggggdddrrrrrkkkrrkkkrrmmm..........',
        '..ggggdddddrrrrrkrrrrkrrmmm...........',
        '..gggdddddddmrrrrrrrrrmmmm............',
        '..ggdddddddddmmmmmmmmmmmm.............',
        '..gddddddddddddmmmmmmmm...............',
        '.gddddddddddd.........................',
        '.gd...................................',
        '......................................'
      ],
      tray: { w: 9, cells:
        'w8 g21 m17 k11 r19 g18 k22 m9 k21 ' +
        'p9 m12 d18 d18 # r15 r15 # g15 ' +
        'd19 r11 r20 d18 r19 r8 g13 d14 r13 ' +
        'm15 k21 g10 g10 r14 r13 k8 r9 # ' +
        'k9= k13 d15 r19 r9 g7 g14= g12 r19 ' +
        'r13 k10 r17 r9= d15 g12 m10 k17 d12 ' +
        '- r17 k14 k10 d8 d8 r9 d8 - ' +
        '- - g21 d12 r8 r17 r17 - - ' +
        '- - - r14 g19 r12 - - -' },
      line: [3,8,0,7,6,1,17,26,12,21,30,20,29,39,31,2,25,32,22,15,48,5,57,41,34,24,66,56,75,11,76,43,55,51,60,52,4,28,77,68,59,27,67,19,65,69,58,38,46,37,10,61,23,40,33,50,45,9,53,44,18,47,14] },
    { id: 17, world: 3, name: 'Pretzel', slots: 3,
      tip: 'Keep 2 slots free when you want a linked pair.',
      pal: { o: ['#ef8a26', 'Orange'], w: ['#f8ecd0', 'Cream'], y: ['#f7cc2a', 'Yellow'], n: ['#7b4a26', 'Brown'], r: ['#d8413a', 'Red'] },
      rows: [
        '........................................',
        '........................................',
        '........................................',
        '........................................',
        '.......oooooo.............oowooow.......',
        '.....ooyyyyooon..........ooyyyoooo......',
        '.....wyyooyywooo........owyyooyyooo.....',
        '....oyyooooyyoooo......woyoowooyyooo....',
        '...wyyooowooyyooon....ooyoowwoooyooon...',
        '...oyoooowoooyyooon..ooyowooooowyyooo...',
        '..ooyoooonnoooyyooo.ooyoooooonoooyooon..',
        '..oyyoooon.noooyoowooyyooowon..woyooon..',
        '..oyywoon...noooyoooyyooooon...ooyoowo..',
        '..oyooown....nowoywwyooooon.....oyoooo..',
        '..wyoooon.....oooyyyrrooonn.....oyoooon.',
        '..wyyooon......oowyyrroonn......oyooown.',
        '..wyyooon......nooyrrooon.......oywooon.',
        '..ooyoown.......oyrroooo.......ooyoooon.',
        '..ooyooon......woyrryooon......wwyoooo..',
        '..ooyoooo......oyrroyyoow......oyoooon..',
        '..nooyooon....oyoooooyooon....ooyoooon..',
        '...ooyowwo....oyooooooyooo....oyyoooon..',
        '...oooyooon..oyyooooooyoowo..ooyowown...',
        '....woyyooo..wyooooowwoyooo..oyooooon...',
        '....oowyowoooyyoooonnooyoooooyyoooonn...',
        '....noooyowooyoowonn.oooyoooyywoooon....',
        '.....ooooyooyooooon..nooyooyyooooon.....',
        '......ooooyyyoooonn...oowyyyooooonn.....',
        '.......ooooyyyooooooooooyyyoooowon......',
        '.......noooooyyyyyyyyyyyoooooooon.......',
        '........nooooooooyyyoooooooooonn........',
        '..........noooowooowooooooooonn.........',
        '...........nooooooooooooooonnn..........',
        '.............nnooooooooonnnn............',
        '................nnnnnnnnn...............'
      ],
      tray: { w: 10, cells:
        'w12 w10 o4 o12 n9 n12 o6 o10 o13 y11 ' +
        'y7? w7 n10 o6 w9 o9 o9 o8 o9? o7? ' +
        'n9 o11 o12 y12 o6 o5 y6= w6 r7 n6 ' +
        '- y11 y11 o6 n9 n10 o12 o12 o11 - ' +
        '- y12 n10 y8 o9 o10? o6 o10? o5 - ' +
        '- o6 o7 o8 y10 o5 y9 y9 o11 - ' +
        '- o12 o9 o12 o9 o11 o9 n6 o10 - ' +
        'o10 y9 o7 o11 o7 o8= o7 o12 o7 o11? ' +
        'w8? o5 o11 o8 y6 o4 o12 o6? o12 y5 ' +
        'o5 r5 y7? o9= y9 - o5 o10 n5 o11?' },
      line: [9,19,29,28,6,4,38,3,5,48,14,37,58,68,47,78,88,98,97,96,27,99,86,89,1,77,87,85,84,13,74,94,92,91,90,81,80,24,83,82,72,75,73,34,12,79,71,44,70,67,64,65,62,17,66,61,63,53,55,52,57,56,51,54,43,46,45,42,25,41,35,36,15,33,32,31,22,21,23,20,2,7,16,10,0,11,18,8] },
    { id: 18, world: 3, name: 'Bumble bee', slots: 3,
      tip: 'Locks, chains and rocks. Find the key first.',
      pal: { b: ['#3f74c9', 'Blue'], s: ['#9fd6ee', 'Sky'], k: ['#2e2a33', 'Ink'], y: ['#f7cc2a', 'Yellow'], w: ['#f8ecd0', 'Cream'], p: ['#f28cb4', 'Pink'], r: ['#d8413a', 'Red'], o: ['#ef8a26', 'Orange'] },
      rows: [
        '...............bbb......................',
        '.............bbsssbb....................',
        '............bsssssssb...bbbbbb..........',
        '...........bsssssssssb.bssssssb.........',
        '...........bssssssssssbssssssssb........',
        '....k.....bskkssbssssssssssssssb........',
        '...kk.....bskkssbsssssssssssssssb.......',
        '....k.....bsksssbsssssssssbsssssb.......',
        '.....k....bsksssbsssssssssbsssssb.......',
        '.....k....bsksssbsssssssssbsssssb.......',
        '......k...bkssssbsssssssssbsssssb.......',
        '......k...bkssssbssyyyyyksbsssssb.......',
        '......kk..bkssskkkkyyyyykkkkysssb.......',
        '.......k..kssyykkkkyyyyykkkkyyysb.......',
        '.....kkkkkkkyyykkkkwwwwwkkkkyyyyb.......',
        '....kkkkkkkkkyykkkkwwwwwkkkkwwwwkk......',
        '...kkkpkkkkkkkykkkkyyyyykkkkywwykk......',
        '..kkkpppkkkkkkkkkkkyyyyykkkkyyyykkk.....',
        '..kkpkkpkkkkkkkkkkkyyyyykkkkyyyykkkk....',
        '..kkkpppkkkkkkkkkkkyyyyykkkkyyyykkkk....',
        '..kkkkkkkkkkkkkkkkkyyyyykkkkyyyykkkkk...',
        '..kkkkkkkkkkkkkkkkkyyyyykkkkyyyykkkkkkk.',
        '..kkrrrkkkkkkkkkkkkyyyyykkkkyyyykkkkk...',
        '..krrrrkkkkkkkykkkkyyyyykkkkyyyykkkk....',
        '...kkrkkkkkkkkykkkkyyyyykkkkyyyykkkk....',
        '....kkkkkkkkkyykkkkyyyyykkkkyyyykkk.....',
        '.....kkkkkkoyyykkkkyyyyykkkkyyyykkk.....',
        '..........oooyykkkkyyyyykkkkyyyykk......',
        '...........ooookkkkyyyyykkkkyyyok.......',
        '............oookkkkyyyyykkkkkooo........',
        '..............okkkkoookokkkkkk..........',
        '...............kkkkoookokkkk.k..........',
        '..............kk......k......kk.........',
        '..............k......kk.................'
      ],
      tray: { w: 10, cells:
        's6 - o9L1 k8 k8 - y6 y10 - k7 ' +
        's8 s6 k12 k9 k10 s7 k12 k11 k5 k6K1 ' +
        'k6 k8 k12 k12 k5 k10 p9= s9 k7 k6 ' +
        'b11 y10 y11 r8 k6 k12 y7 k4 k9 # ' +
        's6 w16 y5 s7 s14 k9 y12 k10 k8 # ' +
        'k10 k10 y12 k8 s10 k12 k9 k8 y12 s8 ' +
        'k11 y6 s13 s10 s12 y9 s5 k12 k10 b11 ' +
        'y5 b6 k9 k11 s6 # b7 k10 o8= y5 ' +
        'y8 b11 k7 y13 s12 y12 # s12 s7 o7 ' +
        '- s13 k10 y9 k10 k6 k7 y7 b6 -' },
      line: [9,19,29,28,38,37,47,57,67,77,2,87,97,98,96,4,95,56,94,76,93,92,91,88,85,89,84,82,81,80,83,7,79,74,72,6,73,70,71,66,63,69,61,48,68,62,64,52,60,65,59,55,58,12,50,54,51,53,45,46,42,40,44,16,43,41,36,35,33,23,31,30,34,27,32,21,22,20,24,25,18,17,15,13,10,3,11,14,0] },
    { id: 19, world: 4, name: 'Teapot', slots: 3,
      tip: 'The blanket tile is a spare slot. Tap it when it opens.',
      pal: { w: ['#f8ecd0', 'Cream'], y: ['#f7cc2a', 'Yellow'], b: ['#3f74c9', 'Blue'], v: ['#9157c2', 'Purple'], s: ['#9fd6ee', 'Sky'], p: ['#f28cb4', 'Pink'] },
      rows: [
        '.......................................w',
        '..................................www..w',
        '..................................www...',
        '.....................................ww.',
        '..................yyyy..............wwww',
        '..................yyyy...............ww.',
        '..................yyyy..................',
        '...............bbbbyybbbb...............',
        '.............bbbbbbbbbbbbbb..........vv.',
        '............vbbbbbbbbbbbbbbv........vvv.',
        '.............bbbbbbbbbbbbbb........vvv..',
        '............bbbbbbbbbbbbbbbb.....bvvv...',
        '....vvbbbbbbssbbbbbbbbbbbbbbbb..bvvvv...',
        '...vvvvvbbbssssbbbbbbbbbbbbbbbbbbvvv....',
        '..yyyy..yyyssssyyyyyyyyyyyyyyyyyyyy.....',
        '..yyy...yyyssssyyyyyyyyyyyyyyyyyyyy.....',
        '..vv....bbbssssbbbbbbbbbbbbbbbbvvv......',
        '.bvv...bbbbssssbbbbpppbbbbppbbbvvv......',
        '.bvv...bbbbbssbbbbbpypbbbppppbbvv.......',
        '.bbv...bbbbbbbbbbbbpppbbbppppbbvv.......',
        '.vbv...bbbbbbbppbbbbbbbbbbppbbbvv.......',
        '..bbb..bbbbbbpyypbbbbbbbbbbbbbbvv.......',
        '..vbb..bbbbbbbppbbbbbpppbbbbbbvvv.......',
        '...vbbbbbbbpbbbbbbbbbpypbbbbbbvvv.......',
        '....vvvbbbpypbbbbbbbbpppbbbbbvvv........',
        '.....vvvvbpypbbbbbpbbbbbbbbbvvvv........',
        '.........vbpbbbbbpypbbbbbbbvvvv.........',
        '..........vbbbbbbpypbbbbbbvvvv..........',
        '...........vbbbbbbpbbbbbbvvvv...........',
        '............vbbbbbbbbbbbbvvv............',
        '.............vvvvvvvvvvvvvv.............',
        '.............vvvvvvvvvvvvvv.............',
        '.............vvvvvvvvvvvvvv.............',
        '........................................'
      ],
      tray: { w: 10, cells:
        'b8 p6 b6 b8 y5 b6 b10 y6 s13 b5 ' +
        'y10 b9 s6 b4 v4 p10 b4 b6 v9 b10 ' +
        'b9 y4 b11 b8 v6 v8 v10 s5 v5 b9 ' +
        'b4 b6 b4 b4 b5 w6 p8 b10 p7 v10 ' +
        '# b4 y9 y6 b7 b4 b11 b10 b7 b5 ' +
        'b5 y4 v9 b10 b5 b4 v9 b5 y8 v7 ' +
        'b7 b6 y5 v4 v7 b8 y9 v6 b5 v4 ' +
        'b6 + b10 v6 # v6 b5 b10 b9 b7 ' +
        '- b8 # p5 y9 v6 b6 p10 w10 - ' +
        '- - v6 v11 b11 b7 b10 b9 - -' },
      line: [9,0,19,3,29,39,49,59,69,79,78,88,87,68,7,97,96,38,95,94,17,93,37,92,86,76,75,85,84,83,73,72,16,77,71,81,70,66,61,65,64,67,60,62,63,56,58,2,57,52,18,54,50,55,53,5,13,51,48,47,45,15,12,46,42,41,36,10,43,44,32,34,8,35,31,11,27,23,1,33,30,14,28,26,25,21,6,20,4,24,22] },
    { id: 20, world: 4, name: 'Pie slice', slots: 3,
      tip: 'Reach the blanket early. A fourth slot makes room.',
      pal: { w: ['#f8ecd0', 'Cream'], n: ['#7b4a26', 'Brown'], r: ['#d8413a', 'Red'], o: ['#ef8a26', 'Orange'], m: ['#7a1f3a', 'Plum'], y: ['#f7cc2a', 'Yellow'], s: ['#9fd6ee', 'Sky'], b: ['#3f74c9', 'Blue'] },
      rows: [
        '......................................',
        '......................................',
        '..............................ww......',
        '.............................wnnw.....',
        '.............................rnnnw....',
        '...........................wwwnnnn....',
        '.........................wrwwrwnnnw...',
        '......................rrwwwrrwwwnnnw..',
        '....................wwrrwwwrrwwwnnnn..',
        '..................wrwrwwrwrwwrwrwnnnw.',
        '................wwwwrwwwwrwwwwrwwwnnnw',
        '..............rwrwwrwrwwrwrwwrwrwwrnnn',
        '...........wrrwwwrrwwwrrwwwrrwnnnnnnn.',
        '.........wwwrrwwwrrwwwrrnnnnnnnnnooo..',
        '.......wwrwrwwrwrnnnnnnnnnoooooooooo..',
        '.....rwwwwrnnnnnnnnnoooooooooomooyyy..',
        '...wrnnnnnnnnnoooomooomooyyoomoooyyy..',
        '.wwnnnnoomoooyyomoomooooyyyyoooomoyo..',
        '.oomoooomoomyyyyoooyyoooyyyyooyyyooo..',
        '.oooomyyyyomyyyyooyyyyooooooooyyyooo..',
        '.oomooyyyymooooooooyymoooomoyyoomooo..',
        '.ooomooooyyyyomooooooyyyyonnnnnnnnnn..',
        '.nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn..',
        '.nnnnnnnnnnnnnnnnnnssssssssssssssssb..',
        '.bssssssssssssssssssssssssssssssssssb.',
        'bssssssssssssssssssssssssssssssssssssb',
        '.bbssssssssssssssssssssssssssssssssbb.',
        '...bbbssssssssssssssssssssssssssbbb...',
        '......bbbbbbssssssssssssssbbbbbb......',
        '............bbbbbbbbbbbbbb............'
      ],
      tray: { w: 10, cells:
        'n9 s7 n7* w11 o7 n8 m11* o4 n13 y9 ' +
        's4 o6* m5 y9 w6 o6 w11 w11 y8 y8 ' +
        's10 b6 s11 y9 y5 s6 o9 o9 y5 n7 ' +
        's8 s6 o8 n5 n10* n5 s5 + w7 s11 ' +
        'b6 w8 y6 n5 o11 n9 r11 m4 o12 n12 ' +
        'n6 s10 n4 r7 o6 w5 s5 o6 n13 n6 ' +
        'o7 o10 w10 s11 n6 w10 o12 n13 b6 b15 ' +
        '- r11 r6 w7 r8 o12 s9 s9 s11 - ' +
        '- - w7 s4 o6 s11 s8 s4 - - ' +
        '- - - w6 b8 r7 s8 - - -' },
      line: [4,7,5,15,25,24,14,35,6,16,3,0,23,22,10,36,37,1,45,38,26,34,17,55,2,65,28,75,66,32,33,85,27,54,84,11,8,46,47,56,42,43,53,63,44,18,95,96,57,74,12,94,93,86,29,83,21,76,20,58,30,40,48,59,19,82,50,87,67,13,72,73,52,31,49,51,41,77,39,60,62,78,68,71,61,69,64,9] },
    { id: 21, world: 4, name: 'Cheese', slots: 3,
      tip: 'Chains and rocks. Count your free slots.',
      pal: { w: ['#f8ecd0', 'Cream'], r: ['#d8413a', 'Red'], g: ['#6bbf45', 'Green'], m: ['#7a1f3a', 'Plum'], y: ['#f7cc2a', 'Yellow'], d: ['#2f6a36', 'Leaf'], o: ['#ef8a26', 'Orange'], n: ['#7b4a26', 'Brown'] },
      rows: [
        '......................................',
        '......................................',
        '......................................',
        '...........................ww.........',
        '.........................wwwww........',
        '.......................wwwwwwwww......',
        '.....................wwwrrwwwwwww.....',
        '...................wwwwrrrrwwwwwww....',
        '.................wwwwwwwwwwwwwwwwww...',
        '...............rrrwwwwwwwwwwrrwggggm..',
        '.............wrrrrwwwwwwwwgggggyyyym..',
        '...........wwwwwwwwwwgggggyyyyyyyyym..',
        '.........wwwwwwggggggyyyyyyyyyyyyyym..',
        '.......wwwgggggyyyyyyyyyyyyydddyyyym..',
        '.....gggggyyyyyyyyyyyyyyyyydrrrdyyym..',
        '...ggyyyyyyyyyddyyyyyyyyyyyrrrrryyym..',
        '.yyyyyyyyyyyyrrrryyyyyyyyyyrrrrryyym..',
        '.yyyyyyyyyyyyrrrryyyyyyyyyyyyryyyyym..',
        '.yyyyyyddyyyyrrrryyyyyddyyyyyyyyyyym..',
        '.yyyyyrrrryyyyrryyyyydrrdyyyyyyydddm..',
        '.yyyyyyrryyyyyyyyyddyyrryyyyyyyyrrrm..',
        '.yyyyyyyyyyyyyyyyyrryyyyyyyyyyyyyrym..',
        '.yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyymo.',
        '.oooooooooooooooooooooooooooooooooooo.',
        '.nnnnnnnoooonnnnoooonnnnnnnnoooooooon.',
        '.oooooooooooooooooooooooooooooooooooo.',
        '.ooonnnnoooooooooooonnnnnnnnnnnnooooo.',
        '.oooooooooooooooooooooooooooooooooooo.',
        '.nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn.',
        '......................................'
      ],
      tray: { w: 10, cells:
        'y6 o6 m4 y13 w6 y9 o11 d5 r12 y9 ' +
        'g13 d13 w10 y5 n6= w11 y9 r8 r7 # ' +
        'n11 r5 y7 w7 y6 o4 n8 y5 n7 o10 ' +
        'r9 w8 y6 o8 # y13 r11 n5 # o9 ' +
        'w5 o8 y8 o11 n5 o7 w7 y5 g5 # ' +
        'o5 # y5 y11 y7 y4 y11 y11 n10= o9 ' +
        'o6 g6 y5 o5 w11 y12 w11 y5 r7 o8 ' +
        'o11= o11 y7 y12 o6 g8 m10 n12 w10 n8 ' +
        'y6 y12 y12 - - - - w8 y12 y9 ' +
        'o10 y7 y12 - - - - y6 y5 y6' },
      line: [3,13,4,1,0,12,23,33,5,43,53,63,11,73,74,6,75,24,76,77,78,88,98,99,89,97,87,8,42,21,32,41,79,67,72,71,14,20,82,92,40,25,81,91,90,26,27,80,10,69,65,64,22,28,50,44,68,62,57,60,30,66,61,36,31,46,47,58,56,55,35,29,52,54,45,18,48,17,39,37,16,2,7,9] },
    { id: 22, world: 4, name: 'Lollipop', slots: 3,
      tip: 'A lock, a key and hidden tiles. The blanket helps.',
      pal: { m: ['#7a1f3a', 'Plum'], g: ['#6bbf45', 'Green'], p: ['#f28cb4', 'Pink'], w: ['#f8ecd0', 'Cream'], y: ['#f7cc2a', 'Yellow'], v: ['#9157c2', 'Purple'], s: ['#9fd6ee', 'Sky'], k: ['#2e2a33', 'Ink'] },
      rows: [
        '...............mmmmmm...............',
        '............mmmmggggmmmm............',
        '..........mmggggggggggggmm..........',
        '.........mmgpppppppppggggmm.........',
        '........mgpppppppppppppggggm........',
        '.......mgppppwyyyyyppppppgggm.......',
        '......mgppwwywyyyyyyyyppppgggm......',
        '.....mmppwwwwyyyyyyyyyypppgggmm.....',
        '.....mpppwwwwyggggggyyyypppgggm.....',
        '....mpppywwwwggggggggyyyypppggym....',
        '....mpppywwwwggpppggggyyypppgggm....',
        '....mppyywwwwgppppppgggyyyppgggm....',
        '...mmppyyywwgppppppppggyyyppgggmm...',
        '...mpppyygggpppyyypppggyyyppgggym...',
        '...mppyyygggppyyyyyppggyyyppgggym...',
        '...mppyyyggpppyyggppgggyyyppgggym...',
        '...mppyyyggpppyygggggggyypppgggym...',
        '...mmpyyygggppyyygggggyyypppgggmm...',
        '....mpyyygggpppyyyyyyyyypppgggym....',
        '....mppyygggpppyyyyyyyyppppgggym....',
        '....mppyyygggppppyyyyyppppgggyym....',
        '.....mpyyyggggpppppppppppgggyym.....',
        '.....mmpyyyggggppppppppgggggymm.....',
        '......mppyyyggggggppgggggggyym......',
        '.......mppyyyygggggggggggyyym.......',
        '........mppyyyyygggggggyyyym........',
        '.........mmpyyyyyyyyyyyyymm.........',
        '..........mmppyyyyyyyyyymm..........',
        '............mmmmpyyymmmm............',
        '............vv.msssmm.v.............',
        '............vvvvskk.vvv.............',
        '............vvvvvkkvvvv.............',
        '............vvvvkkkkvvv.............',
        '............vv.kksskk.v.............',
        '...............ksss.k...............',
        '................sss.................',
        '................sss.................',
        '................sss.................',
        '................sss.................',
        '................sss.................'
      ],
      tray: { w: 10, cells:
        'p6 y9 g17 p7 p16 p6 p9L1 y10 p14 g13 ' +
        'm15 v8 w10 y13? v7 p12K1 p15 m11? g9? m7 ' +
        'g7 y13? y10 y15? p15 y8 y11 g8 y10 p7? ' +
        '- g8 y14 g13 w16 y13 v14 m7 y13 - ' +
        '- p13 s10 y11 g10 p8 p14 g14 m15 - ' +
        '- p10 - y16 k14 y7? m7 - s14 - ' +
        '- - - - y7 p7 - - - - ' +
        '- - - g6 g6 g12 m8 - - - ' +
        '- - m13? m10 - - g14 p15 - - ' +
        'p13 + g10? g11 - - y7? g12 g9 g13' },
      line: [9,19,29,28,38,48,58,47,46,56,55,65,75,76,86,96,97,98,99,87,74,73,83,93,92,91,90,82,64,54,53,45,43,44,42,41,51,37,36,35,32,31,34,33,25,24,26,27,23,22,21,20,10,18,17,16,14,12,13,11,15,7,8,1,2,4,0,3,5,6] },
    { id: 23, world: 4, name: 'Cookie', slots: 3,
      tip: 'Ice, a lock and chains. Think two taps ahead.',
      pal: { n: ['#7b4a26', 'Brown'], o: ['#ef8a26', 'Orange'], w: ['#f8ecd0', 'Cream'], r: ['#d8413a', 'Red'], k: ['#2e2a33', 'Ink'], y: ['#f7cc2a', 'Yellow'] },
      rows: [
        '......................................',
        '......................................',
        '....................nnnn..............',
        '..........nnnnnnnnnnnoonwwn...........',
        '.........nnooooorkooooooown...........',
        '........noooooookkkooooooww...........',
        '.......nooooooookkoooooooowww.........',
        '......nnooooooooooooooorkkoow.........',
        '.....nnoyyyyyrkooooooookkkoow.........',
        '.....noyyyyyykkooooooookkooowwnn......',
        '....nooyyyyyykkooooroooooooooww.......',
        '...nnooryyyyyyoooorkkooooooooowwww....',
        '...noorkkoooooooookkkooooooooooonw....',
        '...nookkkooooooooookoooooorkkooonww...',
        '...noookooooooooooooooooookkkoooonw...',
        '..noooooooooooooooooooooookkkoorknn...',
        '..nooooooooooooooooooooooooooookkknn..',
        '..noooooorkooooooooooooooooooookkknn..',
        '..nooooookkoooooooooooorkooooooooonnn.',
        '..nooooooooooooooooooookkkoooooooonnn.',
        '.nnooooooooooooooooooookkoooooooooonn.',
        '.nooooooooooooooooooooooooooooooooonn.',
        '.nooooooooooooooooooooooooooorkooonnn.',
        '.nooooorkoooorkooooooooooooorkkooonnn.',
        '.noooookkooookkooooooooooooookkooonn..',
        '..noooooooooooooooooooorkkooooooonnn..',
        '..nooooooooooooooooooorkkkooooooonn...',
        '...noooooooooooooooooookkooooooonnn...',
        '....noooooooooorkoooooooooooooonnn....',
        '.....noooorkoookkkooooooooooooonnn....',
        '......noorkkkookkkoooorkooooonnnn.....',
        '.......nokkkkoooooooorkkkooonnnn......',
        '........nnkkoooooooookkkoonnnnn.......',
        '.........nnnnoooooooookonnnnn.........',
        '..........nnnnnnooooooonnnn...........',
        '............nnnnnnnonnnnnn............',
        '...............nnnnnnnnn..............',
        '.................nnnnn................'
      ],
      tray: { w: 10, cells:
        'o14 o5 o8 k12 - - o10 n10 n13* o15 ' +
        'o13 y4L1 o9 o15 o10 n12= o15 n10 o8 o8 ' +
        'n11 n6 o11 n9 y12 o15 o8 o13* o13 o11 ' +
        'k13 o13 k5 o8 r11 o15 k10 o12 k14 o11 ' +
        'o9 o9 n6 r11 o11 n8 k12 o6 o12 w6 ' +
        'o14 o10 o8K1 o5 o11 o11 o9 w16 o12 o9 ' +
        'n14 y7 o10 o14 o15 o15 o6 o9 k8 o12 ' +
        'n12 o5 n7 n15= o14 o6 o14 o5* o12 o5 ' +
        '- k9 o7 o12 n11 o6 o12 o15 o13 - ' +
        '- - o13 k14 o7 o7 o6 n11 - -' },
      line: [7,17,18,28,8,19,38,3,27,48,58,6,68,78,39,88,16,87,97,77,96,95,9,1,94,93,59,69,92,86,83,85,82,81,84,13,75,74,79,76,71,61,72,70,64,0,60,23,63,62,29,66,67,65,50,25,55,57,56,33,53,47,51,52,2,54,37,10,41,45,49,46,11,43,40,26,44,42,34,22,36,31,21,35,24,20,30,12,32,14] },
    { id: 24, world: 4, name: 'Honey jar', slots: 4,
      tip: 'The last picnic. Every part at once.',
      pal: { k: ['#2e2a33', 'Ink'], n: ['#7b4a26', 'Brown'], r: ['#d8413a', 'Red'], p: ['#f28cb4', 'Pink'], s: ['#9fd6ee', 'Sky'], o: ['#ef8a26', 'Orange'], w: ['#f8ecd0', 'Cream'], g: ['#6bbf45', 'Green'], y: ['#f7cc2a', 'Yellow'] },
      rows: [
        '.............................kkkkkkk',
        '............................kknknknk',
        '...kkkkkkkkkkkkkkkkkkkkkkkkkkknknknk',
        '...krrpprrpprrpprrpprrpprrpprrppnknk',
        '...kpprrpprrpprrpprrpprrpprrpprrnknk',
        '...kpprrpprrpprrpprrpprrpprrpprrnknk',
        '...krrpprrpprrpprrpprrpprrpprrppkkkk',
        '...krrpprrpprrpprrpprrpprrpprrppk...',
        '...kpprrpprrpprrpprrpprrpprrpprrk...',
        '...kpprkkkkkkkkkkkkkkkkkkkkkkprrk...',
        '...kkkkksssssssssssssssssssskkkkk...',
        '.......kssssssssssssssssssssk.......',
        '......kksssoossssssssssoossskk......',
        '.....kkooooooooooooooooooooookk.....',
        '....kkooooooooooooooooooooooookk....',
        '...kkooooooooooooooooooooooooonkk...',
        '...koooooooooooooooooooooooooonnk...',
        '...koowwoooooooooooooooooooooonnk...',
        '...koowwoooooooooooooooooooooonnk...',
        '...koowwooooooooggggoooooooooonnk...',
        '...koowwooooogggwwwwgggooooooonnk...',
        '...koowwoooggwwwyyyywwwggooooonnk...',
        '...koowwoogwwwwyyyyyywwwwgoooonnk...',
        '...koowwogwwwyyyyyyyyyywwwgooonnk...',
        '...koowwogwwyyyyywwyyyyywwgooonnk...',
        '...koowwgwwwwyyyyyyyyyywwwwgoonnk...',
        '...koowwgwwwwwwwyyyywwwwwwwgoonnk...',
        '...koowwogwwwyyyyyyyyyywwwgooonnk...',
        '...koowwogwwwyyyywwyyyywwwgooonnk...',
        '...koowwoogwwwwwwwwwwwwwwgoooonnk...',
        '...koowwoooggwwwwwwwwwwggooooonnk...',
        '...koowwooooogggwwwwgggooooooonnk...',
        '...koowwooooooooggggoooooooooonnk...',
        '...koooooooooooooooooooooooooonnk...',
        '...kooooooooooooooooooooooooonnnk...',
        '...koooooooooooooooooooooooonnnnk...',
        '...kknnoooooooooooooooooonnnnnnkk...',
        '....kknnnnnnnnnnnnnnnnnnnnnnnnkk....',
        '.....kkkknnnnnnnnnnnnnnnnnnkkkk.....',
        '........kkkkkkkkkkkkkkkkkkkk........'
      ],
      tray: { w: 10, cells:
        'o7L1 - k14 r17 p9 - s9 p17 - p9 ' +
        '# o18 n14 s14 w8 o15= k14 o14 k17 k14 ' +
        'o11 o19 o8 r10 w13 o18 r17= o20 w15 o8 ' +
        '# o11 k18 g12 k10 y11 # s16 + k12 ' +
        'p22 o10 n9 n17 o15 y9 n9 p12 w18 r15 ' +
        'o10 r20K1 n9 w19 s17 o17 p18 k7 n19 w17 ' +
        'w14 o13 o7 y16 g13 w12 + k13 k8 k18 ' +
        'o7 k9 o13 o14 n12 n17 w10 y16 o16 # ' +
        '- g19 o20 k17 o17 y10 o14 o10 k17 - ' +
        '- o15 - o16 - - r8 - o15 -' },
      line: [2,12,22,32,42,52,43,62,72,82,41,83,93,84,81,91,85,86,96,87,88,98,75,78,76,77,66,71,65,74,61,70,73,63,68,60,67,64,69,59,57,58,56,55,54,51,53,50,47,48,44,46,40,0,49,45,33,35,39,38,31,34,37,28,29,27,24,23,25,21,20,18,17,19,13,14,11,16,7,4,9,6,3] }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.PicnicLevels = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
