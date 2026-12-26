// Pip Farm props (v1.221.0, offline-apps-design/pipfarm-accessories): the farm things each shop level puts in the scene.
// Every shop row (the 6 upgrades and the 3 guards) adds a thing at some of its levels: a basket, a cart, a horseshoe ...
// A thing with `swap` takes the place of the one it names (one basket -> two baskets -> a crate -> a cart).
// No DOM and no rules: it only reads levels (s.lv, s.guard). ui/props.js draws them. Tests: tests/logic-pipfarm-props.test.js.
// slot: where the UI puts it. head (the headland, between the guards), scare (by the Scarecrow), water (by the Rain barrel),
// barn / board / stall (at that building), bunting (strung over the headland), fence (a look of the fence).
(function (root) {
  'use strict';
  var P = root.PipFarm || require('./pipfarm.js');

  var PROPS = [
    // More dice (a plot each level, as before; these are extra)
    { id: 'barrow', row: 'dice', at: 3, name: 'Wheelbarrow', slot: 'head' },
    { id: 'barrow2', row: 'dice', at: 7, name: 'Wheelbarrow of seedlings', slot: 'head', swap: 'barrow' },
    { id: 'flag', row: 'dice', at: 11, name: 'Full field flag', slot: 'barn' },
    // Harvest size
    { id: 'basket', row: 'auto', at: 1, name: 'Harvest basket', slot: 'head' },
    { id: 'basket2', row: 'auto', at: 3, name: 'Two baskets', slot: 'head', swap: 'basket' },
    { id: 'crate', row: 'auto', at: 5, name: 'Pumpkin crate', slot: 'head', swap: 'basket2' },
    { id: 'cart', row: 'auto', at: 7, name: 'Hand cart', slot: 'head', swap: 'crate' },
    { id: 'cart2', row: 'auto', at: 8, name: 'Full hand cart', slot: 'head', swap: 'cart' },
    // Rich soil
    { id: 'sack', row: 'soil', at: 1, name: 'Soil sack', slot: 'stall' },
    { id: 'heap', row: 'soil', at: 5, name: 'Compost heap', slot: 'stall', swap: 'sack' },
    { id: 'bin', row: 'soil', at: 10, name: 'Compost bin', slot: 'stall', swap: 'heap' },
    { id: 'bin2', row: 'soil', at: 15, name: 'Blooming compost bin', slot: 'stall', swap: 'bin' },
    // Weeding
    { id: 'rake', row: 'weed', at: 1, name: 'Rake', slot: 'head' },
    { id: 'rack', row: 'weed', at: 2, name: 'Tool rack', slot: 'head', swap: 'rake' },
    // Twin rows
    { id: 'bunt', row: 'pair', at: 1, name: 'Bunting', slot: 'bunting' },
    { id: 'bunt2', row: 'pair', at: 2, name: 'Double bunting', slot: 'bunting', swap: 'bunt' },
    // Lucky 6
    { id: 'shoe', row: 'lucky', at: 1, name: 'Horseshoe', slot: 'barn' },
    { id: 'clover', row: 'lucky', at: 3, name: 'Clover patch', slot: 'board' },
    { id: 'shoe2', row: 'lucky', at: 5, name: 'Gold horseshoe', slot: 'barn', swap: 'shoe' },
    // Scarecrow (Lv 1 is the Scarecrow itself)
    { id: 'coat', row: 'scare', at: 2, name: 'Crow-proof coat', slot: 'scare' },
    { id: 'scare2', row: 'scare', at: 3, name: 'Second scarecrow', slot: 'scare' },
    // Fence (Lv 1-3 are the fence itself)
    { id: 'gate', row: 'fence', at: 2, name: 'Gate sign', slot: 'fence' },
    { id: 'stone', row: 'fence', at: 3, name: 'Stone wall', slot: 'fence' },
    // Rain barrel (Lv 1 is the barrel and bucket, Lv 3 the pipe)
    { id: 'barrel2', row: 'barrel', at: 2, name: 'Second barrel', slot: 'water' },
    { id: 'mill', row: 'barrel', at: 3, name: 'Windmill pump', slot: 'water' }
  ];
  var BY = {};
  PROPS.forEach(function (p) { BY[p.id] = p; });
  var GUARD_ROWS = { scare: 1, fence: 1, barrel: 1 };

  function level(s, row) { return GUARD_ROWS[row] ? (s.guard ? s.guard[row] || 0 : 0) : (s.lv[row] || 0); }
  // The things on show for these levels, in table order.
  function props(s) {
    var on = PROPS.filter(function (p) { return level(s, p.row) >= p.at; }), gone = {};
    on.forEach(function (p) { if (p.swap) gone[p.swap] = 1; });
    return on.filter(function (p) { return !gone[p.id]; });
  }
  // Ids in b that a was without (what a buy just put out).
  function added(a, b) {
    var had = {};
    a.forEach(function (p) { had[p.id] = 1; });
    return b.filter(function (p) { return !had[p.id]; });
  }

  var PFProps = { PROPS: PROPS, BY: BY, level: level, props: props, added: added };
  P.props = PFProps;
  if (typeof module !== 'undefined' && module.exports) module.exports = PFProps;
  else root.PFProps = PFProps;
})(typeof window !== 'undefined' ? window : globalThis);
