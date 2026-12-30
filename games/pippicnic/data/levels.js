// Pip Picnic levels (v2): data only. Pictures 1-3, 5 and 6 are from Nonogram (games/nonogram/pictures.js, our own
// art), coloured by part; Melon, Donut and Basket are new. rows: '.' empty, a letter a block; pal: letter ->
// [colour, name]; slots: active slots; cols: the tray, each column front first, a tile = letter + ants.
// tests/logic-pippicnic.test.js checks every level: exact counts, solvable, and the casual-bot win % in its band
// (tools/pippicnic-sim.js prints the table).
(function (root) {
  'use strict';
  var LEVELS = [
    { id: 1, name: 'Ice cream', from: 'N10-0020', slots: 3,
      tip: 'Tap a front tile. It takes a free slot and its ants eat that many blocks.',
      pal: { p: ['#f08fb0', 'Pink'], t: ['#d9a35f', 'Cone'] },
      rows: ['...pppp...', '..pppppp..', '.pppppppp.', '.pppppppp.', '..tttttt..', '..tttttt..', '...tttt...', '...tttt...', '....tt....', '....tt....'],
      cols: [['t12', 'p13'], ['t12', 'p13']] },
    { id: 2, name: 'Toadstool', from: 'N10-0007', slots: 3,
      tip: 'Cream is walled in. Its tile waits in the slot, then eats once Red opens a way.',
      pal: { r: ['#d8413a', 'Red'], w: ['#fffaf0', 'Cream'], t: ['#e6c08f', 'Stalk'] },
      rows: ['...rrrr...', '.rrwwrrrr.', 'rrrwwrrwwr', 'rrrrrrrwwr', 'rrrrrrrrrr', '...tttt...', '...tttt...', '...tttt...', '..tttttt..', '..........'],
      cols: [['w4', 'r9', 'r9', 't9'], ['r8', 't9', 'r8', 'w4']] },
    { id: 3, name: 'Cherries', from: 'N10-0019', slots: 2,
      tip: 'Only 2 slots. Send a colour that can eat now.',
      pal: { g: ['#4f9a3c', 'Leaf'], n: ['#8a5a33', 'Twig'], r: ['#cf2f3c', 'Cherry'], w: ['#fff4f4', 'Shine'] },
      rows: ['.....ggg..', '.....n....', '...nn.n...', '...n...n..', '..n....n..', '.rrr.rrrr.', 'rrrr.rwrr.', 'wwrr.rrrr.', '.rr...rr..', '..........'],
      cols: [['n4', 'n4', 'g3', 'w1', 'r8'], ['r8', 'r8', 'w1', 'w1']] },
    { id: 4, name: 'Melon', slots: 3,
      tip: 'Layers: rind, pith, flesh, seeds. A tile can eat some, then wait.',
      pal: { g: ['#4f9a3c', 'Rind'], w: ['#f3efd6', 'Pith'], r: ['#e8475a', 'Flesh'], k: ['#4a3426', 'Seeds'] },
      rows: ['wrrrrrrrrrrw', 'gwrrkrrkrrwg', '.gwrrrrrrwg.', '..gwrkkrwg..', '...gwrrwg...', '....gwwg....', '.....gg.....'],
      cols: [['w4', 'w4', 'g6', 'k2', 'w4'], ['k2', 'r8', 'r9', 'g6', 'r9']] },
    { id: 5, name: 'Big toadstool', from: 'N15-0010', slots: 3,
      tip: 'Look down each column. Waiting tiles fill the slots fast.',
      pal: { r: ['#d8413a', 'Red'], w: ['#fffaf0', 'Spots'], m: ['#8e2b2b', 'Gills'], t: ['#e6c08f', 'Stalk'], g: ['#5aa547', 'Grass'] },
      rows: ['.....rrwrr.....', '...rrrrrrrrr...', '..rrrwwrrrrrr..', '.rrrrwwrrrwwrr.', '.rrrrrrmrrwwrr.', 'rrwwrrrrrrrrrrr', 'rrwwrrrrrrrwwrr', 'rrrrrrrrrrrwwrr', '.mmmmmmmmmmmmm.', '.....ttttt.....', '.....ttttt.....', '.....ttttt.....', '.....ttttt.....', '....ttttttt....', 'ggggggggggggggg'],
      cols: [['w3', 'w3', 'm3', 'r20', 'r18', 'r20'], ['w4', 'w4', 'm4', 't13', 't14', 'g7'], ['r20', 'm4', 'w3', 'g8', 'm3']] },
    { id: 6, name: 'Cupcake', from: 'N15-0011', slots: 4,
      tip: 'A big tile may eat what it can reach, then wait for the rest.',
      pal: { r: ['#d8313f', 'Cherry'], p: ['#f4a3c0', 'Icing'], n: ['#8a5a33', 'Bands'], t: ['#e2b27a', 'Case'], w: ['#fff3dc', 'Cream'] },
      rows: ['.......r.......', '......rr.......', '.....ppppp.....', '...ppprppppp...', '..pppppppprpp..', '.pprpppppppppp.', '.ppppppprppppp.', '..nnnnnnnnnnn..', '..twwtwwwtwwt..', '..nnnnnnnnnnn..', '..twwtwwwtwwt..', '...nnnnnnnnn...', '...twwtwtwwt...', '...nnnnnnnnn...', '...............'],
      cols: [['w3', 'r2', 'n10', 'n10', 't6', 'n10'], ['r2', 'w3', 't6', 'w3', 'p16', 'p16'], ['r3', 'w4', 'w3', 'n10', 'w3', 'p15']] },
    { id: 7, name: 'Donut', slots: 5,
      tip: 'The jam sits in the hole. Open the dough first.',
      pal: { n: ['#c98a4b', 'Dough'], p: ['#f4a3c0', 'Icing'], y: ['#f2c94c', 'Lemon'], b: ['#5b8fd9', 'Blue'], r: ['#b8323a', 'Jam'] },
      rows: ['...nnnnn...', '..npppppn..', '.npypbpypn.', 'nppbnnnpbpn', 'npynrrrnypn', 'nppnrrrnppn', 'npbnrrrnbpn', 'nppynnnyppn', '.npbpppbpn.', '..npppppn..', '...nnnnn...'],
      cols: [['y3', 'r4', 'b4', 'p7', 'p7'], ['y3', 'p7', 'n10', 'p7', 'n10'], ['b3', 'p7', 'r5', 'n10', 'n10']] },
    { id: 8, name: 'Basket', slots: 6,
      tip: 'Many small tiles. Keep a slot free for the colour you need next.',
      pal: { n: ['#8a5a33', 'Wicker'], t: ['#e2b27a', 'Straw'], w: ['#fffaf0', 'Cloth'], r: ['#4a7fc1', 'Check'], a: ['#d8413a', 'Apple'], g: ['#5aa547', 'Leaf'], y: ['#e8b04a', 'Bread'] },
      rows: ['....nnnnnn....', '...n......n...', '..n..g.....n..', '..n.aa.yyy.n..', '.wrwaayyyyywr.', '.rwrwrwrwrwrw.', 'nnnnnnnnnnnnnn', '.ntntntntntnt.', '.tntntntntntn.', '..nnnnnnnnnn..'],
      cols: [['g1', 't6', 'y2', 'a2', 'n16', 'n16', 'n16'], ['y2', 't6', 'a1', 'w3', 'r2', 'w3', 'w3'], ['r2', 'r2', 'y2', 'y2', 'r2', 'a1']] }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.PicnicLevels = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
