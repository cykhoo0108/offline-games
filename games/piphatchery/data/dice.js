// Pip Hatchery data: the 6 dice. Tables only. A face is a short code: letter + count per good, then *n danger dots.
// Goods: L Leaf, F Fang, X Star (wild spark), C Coin, P Path, S Shield, h Snack Hut, w Whirly, t Trinket Stall, A any 1 thing.
// "S1/L1" is an A-or-B face. Most faces carry danger; danger only counts on the left-over die.
(function (root) {
  'use strict';
  var D = root.HatchData = root.HatchData || {};
  D.DICE = [
    { id: 'sprout', name: 'Sprout', mark: 'leaf', color: '#4f9e3a', faces: ['L2', 'L1C1', 'L1P1', 'L2*2', 'X1*2', 'S1/L1*1'] },
    { id: 'snap', name: 'Snap', mark: 'fang', color: '#d4533d', faces: ['F1L1', 'F1*1', 'F1/L1', 'F2*3', 'X1*3', 'C2*1'] },
    { id: 'sun', name: 'Sun', mark: 'coin', color: '#e0a21a', faces: ['C2', 'C3*2', 'C2S1', 'C2/P2', 'h1*1', 'C2L1*1'] },
    { id: 'pebble', name: 'Pebble', mark: 'path', color: '#8a8478', faces: ['P2', 'P3*1', 'P1S1', 'P1C1*1', 'w1*2', 'P2L1*2'] },
    { id: 'guard', name: 'Guard', mark: 'shield', color: '#3a78c2', faces: ['S2', 'S1C1*1', 'S1P1', 'S1/F1*1', 't1*2', 'S2L1*2'] },
    { id: 'wish', name: 'Wish', mark: 'star', color: '#8b5cc4', faces: ['X1*1', 'A1*1', 'w1*1', 'h1*1', 'C3*2', 't1*2'] }
  ];
  D.GOODS = {
    L: { k: 'L', name: 'Leaf' }, F: { k: 'F', name: 'Fang' }, X: { k: 'X', name: 'Star' }, C: { k: 'C', name: 'Coin' },
    P: { k: 'P', name: 'Path' }, S: { k: 'S', name: 'Shield' }, h: { k: 'h', name: 'Snack Hut' }, w: { k: 'w', name: 'Whirly' },
    t: { k: 't', name: 'Trinket Stall' }, A: { k: 'A', name: 'Any 1 thing' }
  };
  D.ANY = ['L', 'F', 'X', 'C', 'P', 'S'];   // what "any 1 thing" may be
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
