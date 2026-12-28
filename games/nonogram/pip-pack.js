// Linked games Phase 7 (v1.233.0): the Nonogram Pip pack, 10 of our own pictures of Pip game heroes. A gated mode: it
// opens with 30 Nonogram puzzles solved (or a link or Pennies, js/collect-data.js nonogram.mode.pip). APPEND ONLY: a
// code like P10-0002 is the 2nd 10 x 10 picture here. Same rows-of-letters form and colours as pictures.js; every
// picture is checked by tests/logic-link7.test.js: line logic alone solves it, and its clues fit at 320 px.
(function (root) {
  'use strict';
  var N = typeof module === 'object' && module.exports ? require('./nonogram.js') : root.Nonogram;

  N.addPack(10, [
    ['Pip', ['...oooo...', '.oooooooo.', 'oooooooooo', 'oo..oo..oo', 'oo.koo.koo', 'oooooooooo', 'oo.oooo.oo', '.oo....oo.', '..oooooo..', '...oooo...']],
    ['Climb die', ['kkkkkkkkkk', 'k........k', 'k.kk..kk.k', 'k.kk..kk.k', 'k...kk...k', 'k...kk...k', 'k.kk..kk.k', 'k.kk..kk.k', 'k........k', 'kkkkkkkkkk']],
    ['Path bug', ['..k....k..', '...k..k...', '..gggggg..', '.gg.gg.gg.', 'gggggggggg', '.gggggggg.', 'kgg.gg.ggk', '.gggggggg.', 'k.gggggg.k', '...k..k...']],
    ['Rail engine', ['.kk.......', '.kk..rrrr.', 'rrrrrr..r.', 'rrrrrr..r.', 'rrrrrrrrrr', 'rrrrrrrrrr', '..........', '.kk..kk.kk', '.kk..kk.kk', 'ssssssssss']],
    ['Swap button', ['..bbbbbb..', '.bbbbbbbb.', 'bbbbbbbbbb', 'bb..bb..bb', 'bb..bb..bb', 'bbbbbbbbbb', 'bb..bb..bb', 'bb..bb..bb', '.bbbbbbbb.', '...bbbb...']],
    ['Swirl orb', ['...vvvv...', '.vvvvvvvv.', '.vv....vv.', 'vv.vvvv.vv', 'vv.v..v.vv', 'vv.v.vv.vv', 'vv.v....vv', '.vv.vvvvv.', '.vvv....v.', '...vvvvv..']]
  ]);
  N.addPack(15, [
    ['Farm scarecrow', ['.....nnnnn.....', '....nnnnnnn....', '..nnnnnnnnnnn..', '.....ttttt.....', '.....t.tt.t....', '.....ttttt.....', '......t.t......', 'nnnnrrrrrrrnnnn', '....rr.r.rr....', '....rrrrrrr....', '....rr.r.rr....', '.....bbbbb.....', '.......n.......', '.......n.......', '.....nnnnn.....']],
    ['Parade drum', ['.kk............', '..kk.......kk..', '...kk.....kk...', '....kk...kk....', '..rrrrrrrrrrr..', '.rrrrrrrrrrrrr.', '.rr..rrrrr..rr.', '.rrr..rrr..rrr.', '.rrrr..r..rrrr.', '.rrrrr...rrrrr.', '.rrrrrr.rrrrrr.', '.rrrrrrrrrrrrr.', '.rrrrrrrrrrrrr.', '..rrrrrrrrrrr..', '...............']],
    ['Burrow worm', ['...............', '..........ppp..', '.........ppppp.', '.........p.p.p.', '.........ppppp.', '..ppp.....ppp..', '.ppppp....ppp..', 'ppp.ppp..ppp...', 'pp...ppppppp...', 'pp....ppppp....', '...............', 'nnnnnnnnnnnnnnn', 'nn.nnnnn.nnnn.n', 'nnnnn.nnnnn.nnn', 'nnnnnnnnnnnnnnn']],
    ['Pip Town house', ['.......r.......', '......rrr......', '.....rrrrr.....', '....rrrrrrr....', '...rrrrrrrrr...', '..rrrrrrrrrrr..', '.rrrrrrrrrrrrr.', '..ttttttttttt..', '..t..tttttt.t..', '..t..tttttt.t..', '..tttttt..ttt..', '..tttttt..ttt..', '..t..ttt..ttt..', '..tttttt..ttt..', 'ggggggggggggggg']]
  ]);
})(this);
