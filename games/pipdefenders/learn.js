// Pip Defenders "Learn to play": the set first turn, the steps and their checks. Pure logic (no DOM),
// loaded by the page and by tests/logic-pipdefenders-learn.test.js. The bubble and ring are learn-ui.js.
(function (root) {
  'use strict';
  var PD = (typeof module === 'object' && module.exports) ? require('./pipdefenders.js') : root.PipDefenders;
  var HAND = ['soldier', 'tincan', 'patchup', 'standfirm', 'lance', 'tidyup'];
  var BOOST = 'crumbs', REVEAL = 'sock';   // the villain's boost card (+0), then the encounter card: a Lost Sock

  // Tin Knight vs Dust King, Standard, on the alter-ego side. A set hand, HP 6 of 10 (so Rest heals),
  // and the top of the encounter deck set, so the villain phase is the same every time.
  function setup() {
    var S = PD.newGame({ hero: 'tin', villain: 'dust', mode: 'std', seed: 20261230 });
    var all = S.deck.concat(S.hand);
    HAND.forEach(function (c) { all.splice(all.indexOf(c), 1); });
    S.hand = HAND.slice(); S.deck = all;
    [BOOST, REVEAL].forEach(function (c) { S.edeck.splice(S.edeck.indexOf(c), 1); });
    S.edeck.push(REVEAL, BOOST);   // drawn from the end: the boost first, then the reveal
    S.id.hp = 6;
    S.hist = []; S.log = ['Learn to play. You start as Wind-Up.'];
    return S;
  }
  function handIdx(S, c) { return S.hand.indexOf(c); }

  // A step: say (the bubble), ring (what to tap or look at, a CSS selector from the view), and
  // done(v): v = { S, sel, pay, busy } (the page's state). next: info only, with a Next button.
  var STEPS = [
    { say: 'This is your hand. You play these cards.', next: true, ring: function () { return '#hand'; } },
    { say: 'Tap Toy Soldier. It is an ally, a helper.',
      ring: function (v) { return '#hand [data-i="' + handIdx(v.S, 'soldier') + '"]'; },
      done: function (v) { return !!v.sel && v.sel.k === 'play' && v.S.hand[v.sel.i] === 'soldier'; } },
    { say: 'It costs 2. Tap Tin Can to pay. It pays 2.',
      ring: function (v) { return '#hand [data-i="' + handIdx(v.S, 'tincan') + '"]'; },
      done: function (v) { return !!v.sel && v.pay.indexOf(handIdx(v.S, 'tincan')) >= 0; } },
    { say: 'Now tap Pay.', ring: function () { return '#b-pay'; },
      done: function (v) { return PD.allies(v.S).length > 0; } },
    { say: 'Your hero is hurt. Tap Rest to heal.', ring: function () { return '#b-a1'; },
      done: function (v) { return v.S.id.ex && v.S.id.hp > 6; } },
    { say: 'Tap End turn when you are done.', ring: function () { return '#b-end'; },
      done: function (v) { return v.S.phase !== 'player' || v.S.round > 1; } },
    { say: 'Now the villain moves. Watch the mess go up.', ring: function () { return '#mainsch'; },
      done: function (v) { return v.S.round > 1 && v.S.phase === 'player' && !v.busy; } },
    { say: 'A Lost Sock came in. Flip to your hero, then Swing at it!', next: true, ring: function () { return '#minions'; } }
  ];
  var END = { title: 'You\u2019re ready!', say: 'Now play a real game. Keep the mess low!' };

  var PDLearn = { KEY: 'og.pipdefenders.learn.v1', HAND: HAND, BOOST: BOOST, REVEAL: REVEAL, setup: setup, STEPS: STEPS, END: END };
  if (typeof module === 'object' && module.exports) module.exports = PDLearn;
  else root.PDLearn = PDLearn;
})(typeof window !== 'undefined' ? window : globalThis);
