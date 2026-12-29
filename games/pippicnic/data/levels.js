// Pip Picnic levels: data only. Pictures from Nonogram (games/nonogram/pictures.js, our own art), coloured by part.
// rows: '.' empty, a letter a pixel; pal: letter -> [colour, name]; from: the Nonogram picture it came from.
// Every level is checked by tests/logic-pippicnic.test.js: it can be won, and levels 3-5 have a losing order.
(function (root) {
  'use strict';
  var LEVELS = [
    { id: 1, name: 'Ice cream', from: 'N10-0020',
      tip: 'Tap a nest. Its ants eat every pixel of that colour.',
      pal: { p: ['#f08fb0', 'Pink'], t: ['#d9a35f', 'Cone'] },
      rows: ['...pppp...', '..pppppp..', '.pppppppp.', '.pppppppp.', '..tttttt..', '..tttttt..', '...tttt...', '...tttt...', '....tt....', '....tt....'] },
    { id: 2, name: 'Toadstool', from: 'N10-0007',
      tip: 'Ants walk through empty cloth and their own colour only.',
      pal: { r: ['#d8413a', 'Red'], w: ['#fffaf0', 'Cream'], t: ['#e6c08f', 'Stalk'] },
      rows: ['...rrrr...', '.rrwwrrrr.', 'rrrwwrrwwr', 'rrrrrrrwwr', 'rrrrrrrrrr', '...tttt...', '...tttt...', '...tttt...', '..tttttt..', '..........'] },
    { id: 3, name: 'Cherries', from: 'N10-0019',
      tip: 'One swarm a colour. Crumbs left behind stay for good.',
      pal: { g: ['#4f9a3c', 'Leaf'], n: ['#8a5a33', 'Twig'], r: ['#cf2f3c', 'Cherry'], w: ['#fff4f4', 'Shine'] },
      rows: ['.....ggg..', '.....n....', '...nn.n...', '...n...n..', '..n....n..', '.rrr.rrrr.', 'rrrr.rwrr.', 'wwrr.rrrr.', '.rr...rr..', '..........'] },
    { id: 4, name: 'Big toadstool', from: 'N15-0010',
      tip: 'Look for a colour that is half hidden.',
      pal: { r: ['#d8413a', 'Red'], w: ['#fffaf0', 'Spots'], m: ['#8e2b2b', 'Gills'], t: ['#e6c08f', 'Stalk'], g: ['#5aa547', 'Grass'] },
      rows: ['.....rrwrr.....', '...rrrrrrrrr...', '..rrrwwrrrrrr..', '.rrrrwwrrrwwrr.', '.rrrrrrmrrwwrr.', 'rrwwrrrrrrrrrrr', 'rrwwrrrrrrrwwrr', 'rrrrrrrrrrrwwrr', '.mmmmmmmmmmmmm.', '.....ttttt.....', '.....ttttt.....', '.....ttttt.....', '.....ttttt.....', '....ttttttt....', 'ggggggggggggggg'] },
    { id: 5, name: 'Cupcake', from: 'N15-0011',
      tip: 'Plan the whole order before the first tap.',
      pal: { r: ['#d8313f', 'Cherry'], p: ['#f4a3c0', 'Icing'], n: ['#8a5a33', 'Bands'], t: ['#e2b27a', 'Case'], w: ['#fff3dc', 'Cream'] },
      rows: ['.......r.......', '......rr.......', '.....ppppp.....', '...ppprppppp...', '..pppppppprpp..', '.pprpppppppppp.', '.ppppppprppppp.', '..nnnnnnnnnnn..', '..twwtwwwtwwt..', '..nnnnnnnnnnn..', '..twwtwwwtwwt..', '...nnnnnnnnn...', '...twwtwtwwt...', '...nnnnnnnnn...', '...............'] }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.PicnicLevels = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
