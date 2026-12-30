// Pip Hatchery "Learn to play": one guided solo round on a fixed code, one rule a step. Pure logic (no DOM): the
// steps, what each tap waits for, and the fixed game. Loaded by the page and by tests/logic-piphatchery-learn.test.js.
// A step has 1-3 taps ("acts"); each act: { text, pane, ring (a CSS selector inside the play view), done(st) }.
// An info act has no done(): the bubble shows Next. st: { g: the game, pen: the beast whose pen is being placed }.
(function (root) {
  'use strict';
  var H = root.Hatch || (typeof require === 'function' ? require('../piphatchery.js') : null);
  // HATCH-2434: Pip sits on dice 1 and 5 and on Forage and Stash. Die 2 is Sprout (2 Leaf), die 6 is Sun (2 Coins,
  // 1 Leaf); the last 2 are Pebble (1 Path, 1 Shield) and Guard (1 danger). No face needs a pick.
  var CODE = 'HATCH-2434', SPROUT = 1, SUN = 5, GOODS = 2, BEAST = 'mossmoo', KEEPER = H.HOME_IDS[0];

  function newGame() {
    var g = H.newGame({ mode: 'solo', code: CODE, map: 'A', starter: true, names: ['You'] });
    H.pickGoals(g, g.deal.goals.slice(0, 3));
    g.learn = true;
    return g;
  }
  function me(st) { return st.g.sheets[0]; }
  function rs(st) { return me(st).rs || {}; }
  function drafted(st, i) { var d = st.g.draft; return st.g.r > 0 || st.g.phase !== 'draft' || (d && d.by[i] === 0); }
  function turns(st) { return st.g.r > 0 || st.g.phase !== 'draft'; }
  function hatched(st) { return me(st).bz[BEAST].n > 0; }

  var STEPS = [
    { id: 'draft', acts: [
      { text: 'Pip took 2 dice. You take 2. Tap this die.', pane: 'dice', ring: '[data-die="' + SPROUT + '"]', done: function (st) { return drafted(st, SPROUT); } },
      { text: 'Good! Now tap this die too.', pane: 'dice', ring: '[data-die="' + SUN + '"]', done: function (st) { return drafted(st, SUN); } }] },
    { id: 'gain', acts: [
      { text: 'One of the last 2 gives you its goods. Tap it.', pane: 'dice', ring: '[data-split="' + GOODS + '"]', done: turns },
      { text: 'Tap Gain to get what your dice show.', pane: 'dice', ring: '#dk-gain', done: function (st) { return st.g.r > 0 || !!rs(st).gained; } }] },
    { id: 'job', acts: [
      { text: 'Each die does one job. Tap Hatch for die 1.', pane: 'dice', ring: '[data-job="hatch"][data-di="0"]', done: function (st) { return st.g.r > 0 || rs(st).jobs[0] === 'hatch'; } }] },
    { id: 'hatch', acts: [
      { text: 'Your Leaf can hatch a Mossmoo. Tap Hatch.', pane: 'lab', ring: '[data-hatch="' + BEAST + '"]', done: function (st) { return st.pen === BEAST || hatched(st); } },
      { text: 'Its pen goes on the park. Tap Place it here.', pane: 'park', ring: '#pk-place', done: hatched },
      { text: 'Your first beast! Tap Done hatching.', pane: 'lab', ring: '#lb-done', done: function (st) { return st.g.r > 0 || (hatched(st) && !(rs(st).hatch > 0)); } }] },
    { id: 'echo', acts: [
      { text: 'Die 2 does a job too. Tap Echo to get its goods again.', pane: 'dice', ring: '[data-job="echo"][data-di="1"]', done: function (st) { return st.g.r > 0 || rs(st).jobs[1] === 'echo'; } }] },
    { id: 'pay', acts: [
      { text: 'Coins pay Keepers. Tap this Keeper to pay 1 coin.', pane: 'crew', ring: '[data-pay="' + KEEPER + '"]', done: function (st) { return (me(st).pay[KEEPER] || 0) > 0; } }] },
    { id: 'danger', acts: [
      { text: 'Danger lets beasts out. Shields keep them in. You are safe.', pane: null, ring: '#st-danger' }] },
    { id: 'end', acts: [
      { text: 'All done! Tap End my round.', pane: 'dice', ring: '#dk-end', done: function (st) { return st.g.r > 0; } }] }
  ];
  var END = { title: 'You\u2019re ready!', text: 'That was one round. A game has 6.' };

  // Every act in order: [{ step, act, n (the act's number in its step) }].
  var FLAT = [];
  STEPS.forEach(function (s, i) { s.acts.forEach(function (a, k) { FLAT.push({ step: i, k: k, act: a }); }); });
  // The act to show from index i: skip acts already done (never past an info act). FLAT.length: the end.
  function next(i, st) {
    while (i < FLAT.length && FLAT[i].act.done && FLAT[i].act.done(st)) i++;
    return i;
  }
  // Is the round over (the guide's end)?
  function over(st) { return st.g.r > 0; }

  var L = { CODE: CODE, KEY: 'og.piphatchery.learn.v1', STEPS: STEPS, FLAT: FLAT, END: END, newGame: newGame, next: next, over: over,
    PICK: { sprout: SPROUT, sun: SUN, goods: GOODS, beast: BEAST, keeper: KEEPER } };
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.HatchLearn = L;
})(typeof window !== 'undefined' ? window : globalThis);
