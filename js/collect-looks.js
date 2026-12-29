// Looks for 4 adventure games (v1.261.0, offline-apps-design/new-ideas/looks-4/NOTES.md): the Collection tables for the
// Looks rows of Pip Parade (garland), Pip Farm (field), Pip Swap (buttons) and Bug Path (tower box), and their festival
// pieces. Tables only, no rules. Loads right after js/collect-data.js on every page that has it (a page without these
// items would drop them from the save); in node js/collect-data.js adds them itself. Looks never change play.
// Routes as in js/collect-data.js, plus { played: stats id, n } (that game's Stats games, js/link-collect.js): Pip Farm
// records a replant and has no wins.
(function (root) {
  'use strict';
  var ROWS = {
    pipparade: [{ kind: 'garland', def: 'pipparade.garland.none' }],
    pipfarm: [{ kind: 'field', def: 'pipfarm.field.meadow' }],
    pipswap: [{ kind: 'buttons', def: 'pipswap.buttons.classic' }],
    bugpath: [{ kind: 'box', def: 'bugpath.box.card' }]
  };
  var KINDS = { garland: 'Garland', field: 'Field', buttons: 'Buttons', box: 'Towers' };
  // fest pieces: [festival, item id]. Each joins its festival's items (after the ones it had).
  var FEST = [['kite', 'pipparade.garland.kite'], ['cny', 'pipfarm.field.mandarin'], ['rain', 'pipswap.buttons.rain'], ['snow', 'bugpath.box.frost']];
  var FT = {
    kite: 'Kite Week (1-7 Mar): 5 wins in 3 different groups', cny: 'Chinese New Year (15 days from New Year day): win on 5 different days',
    rain: 'Rain Week (1-7 Jun): 5 daily puzzle wins', snow: 'Snow Week (15-21 Dec): wins in 7 different games'
  };
  function fest(id, game, name, f) { return { id: id, game: game, name: name, fest: f, task: FT[f], routes: [{ fest: f }], price: 25 }; }
  var ITEMS = [
    { id: 'pipparade.garland.none', game: 'pipparade', name: 'None', starter: true },
    { id: 'pipparade.garland.bunting', game: 'pipparade', name: 'Paper Bunting', task: 'Win 5 Pip Parade fights', routes: [{ own: true, won: 'pipparade', n: 5 }], price: 15 },
    { id: 'pipparade.garland.lights', game: 'pipparade', name: 'Fairy Lights', task: 'Win 20 Pip Parade fights', routes: [{ own: true, won: 'pipparade', n: 20 }], price: 20 },
    { id: 'pipparade.garland.stars', game: 'pipparade', name: 'Paper Stars', task: 'Win 40 Pip Parade fights', routes: [{ own: true, won: 'pipparade', n: 40 }], price: 25 },
    fest('pipparade.garland.kite', 'pipparade', 'Kite String', 'kite'),
    { id: 'pipfarm.field.meadow', game: 'pipfarm', name: 'Meadow', starter: true },
    { id: 'pipfarm.field.orchard', game: 'pipfarm', name: 'Orchard', task: 'Replant your farm 2 times', routes: [{ own: true, played: 'pipfarm', n: 2 }], price: 15 },
    { id: 'pipfarm.field.paddy', game: 'pipfarm', name: 'Paddy Field', task: 'Replant your farm 5 times', routes: [{ own: true, played: 'pipfarm', n: 5 },
      { rails: 'my', n: 8, task: 'Pip Rails: 8 solo quests on Malaysia', go: 'piprails' }], price: 20 },
    { id: 'pipfarm.field.seaside', game: 'pipfarm', name: 'Seaside', task: 'Replant your farm 8 times', routes: [{ own: true, played: 'pipfarm', n: 8 }], price: 25 },
    fest('pipfarm.field.mandarin', 'pipfarm', 'Mandarin Grove', 'cny'),
    { id: 'pipswap.buttons.classic', game: 'pipswap', name: 'Classic', starter: true },
    { id: 'pipswap.buttons.wood', game: 'pipswap', name: 'Wood Toggles', task: 'Beat a World 1 boss', routes: [{ own: true, swapBoss: 1 }], price: 15 },
    { id: 'pipswap.buttons.shell', game: 'pipswap', name: 'Seashell', task: 'Win 40 Pip Swap levels', routes: [{ own: true, won: 'pipswap', n: 40 }], price: 20 },
    { id: 'pipswap.buttons.sweet', game: 'pipswap', name: 'Sweet Shop', task: 'Beat a World 3 boss', routes: [{ own: true, swapBoss: 3 }], price: 25 },
    fest('pipswap.buttons.rain', 'pipswap', 'Raindrops', 'rain'),
    { id: 'bugpath.box.card', game: 'bugpath', name: 'Card', starter: true },
    { id: 'bugpath.box.picnic', game: 'bugpath', name: 'Picnic Cloth', task: 'Win all 5 stages of world 1', routes: [{ own: true, bpWorld: 1 }], price: 15 },
    { id: 'bugpath.box.crane', game: 'bugpath', name: 'Paper Crane', task: 'Win all 5 stages of world 3', routes: [{ own: true, bpWorld: 3 }], price: 20 },
    { id: 'bugpath.box.pale', game: 'bugpath', name: 'Pale Stone', task: 'Win 40 Bug Path stages', routes: [{ own: true, won: 'bugpath', n: 40 }], price: 25 },
    fest('bugpath.box.frost', 'bugpath', 'Frost', 'snow')
  ];
  // The games the Collection's Looks list shows these rows for; LIGHT: art-led games with a light-only look.
  var GAMES = ['pipparade', 'pipfarm', 'pipswap', 'bugpath'], LIGHT = ['pipfarm', 'pipswap', 'bugpath'];
  function add(C) {
    if (!C || C.LOOKS4) return C;
    C.LOOKS4 = { games: GAMES, light: LIGHT };
    Object.keys(ROWS).forEach(function (g) { C.ROWS[g] = ROWS[g]; });
    Object.keys(KINDS).forEach(function (k) { C.KINDS[k] = KINDS[k]; C.TRY_KINDS.push(k); });
    ITEMS.forEach(function (it) { C.ITEMS.push(it); });
    FEST.forEach(function (p) { C.FESTS.forEach(function (x) { if (x.id === p[0] && x.items.indexOf(p[1]) < 0) x.items.push(p[1]); }); });
    return C;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { add: add };
  else add(root.OGCollectData);
})(typeof window !== 'undefined' ? window : globalThis);
