// Gin Rummy "Learn to play": the fixed first hand and its steps. Pure logic (no DOM), loaded by the page and by
// tests/logic-gin-learn.test.js. The learner (player 0) goes first; the computer's two moves are scripted.
// A step: { id, text, ring, allow, info }. ring: 'stock' | 'pile' | 'knock' | 'hand' | a card number.
// allow: the move tokens the learner may play on this step ('s', 'x<c>', 'k<c>', and 'sel<c>' to pick a card).
// info: a step read with a Next button; the others end when done(step, state) is true.
(function (root) {
  'use strict';
  var G = root.Gin || (typeof require === 'function' ? require('./gin.js') : null);
  var C = G.card;
  var MINE = ['4H', '5H', '6H', '8S', '8D', '8C', '2C', 'KS', '9D', '3S'].map(C);
  var BOT = ['2D', '4S', '6C', '7D', '9C', 'JH', 'QD', 'KC', '10S', '5D'].map(C);
  var UP = C('QC');
  // The stock from the top down: the learner's first card, the computer's card, the learner's second card.
  var TOP = ['7H', 'AD', '3H'].map(C);
  var KS = C('KS'), KC = C('KC'), NINE = C('9D'), SEVEN = C('7H');

  // The hand, in the shape Gin.deal makes (dealer 1, so player 0 goes first).
  function deal() {
    var used = {}, rest = [];
    MINE.concat(BOT, [UP], TOP).forEach(function (c) { used[c] = 1; });
    for (var c = 0; c < 52; c++) if (!used[c]) rest.push(c);
    var stock = rest.concat(TOP.slice().reverse());   // the top of the stock is the end of the array
    return { seed: 0, dealer: 1, hands: [MINE.slice(), BOT.slice()], pile: [UP], stock: stock, turn: 0, phase: 'draw',
      took: -1, log: [], moves: [], end: null, learn: true };
  }
  function replay(moves) {
    var h = deal(), ok = 0;
    for (var i = 0; i < (moves || []).length; i++) { if (G.play(h, moves[i])) break; ok++; }
    h.ok = ok;
    return h;
  }
  // The computer's move, in the shape Gin.think answers: it takes the stock and throws its King.
  function think(h) { return h.phase === 'draw' ? 'stock' : { c: KC, knock: false }; }

  var STEPS = [
    { id: 'draw', text: 'Tap the deck to take a card.', ring: 'stock', allow: ['s'] },
    { id: 'fits', text: 'Your new 7 fits your run. A run is cards in a row.', ring: SEVEN, info: true },
    { id: 'pick', text: 'Throw away a card you do not need. Tap the King.', ring: KS, allow: ['sel' + KS] },
    { id: 'throw', text: 'Tap the pile to throw it away.', ring: 'pile', allow: ['sel' + KS, 'x' + KS] },
    { id: 'safe', text: 'Cards with a green line are safe. They are in a set or run.', ring: 'hand', info: true },
    { id: 'draw2', text: 'Your turn again. Tap the deck.', ring: 'stock', allow: ['s'] },
    { id: 'pick2', text: 'The 3 joined your run! Now tap the 9.', ring: NINE, allow: ['sel' + NINE] },
    { id: 'knock', text: 'Your loose points are low. Tap Knock!', ring: 'knock', allow: ['sel' + NINE, 'k' + NINE] }
  ];
  var END = { title: 'You\u2019re ready!', text: 'You won the hand. Now play a real game.' };

  // st: { moves: [tokens], sel, end, turn, phase }. Is this step finished?
  function done(i, st) {
    var n = st.moves.length;
    switch (STEPS[i].id) {
      case 'draw': return n >= 1;
      case 'pick': return n >= 2 || st.sel === KS;
      case 'throw': return n >= 2;
      case 'draw2': return n >= 5;
      case 'pick2': return n >= 6 || st.sel === NINE;
      case 'knock': return !!st.end;
      default: return false;
    }
  }
  // Can the Next button of an info step be used now? (After the throw, wait for the computer.)
  function ready(i, st) {
    if (STEPS[i].id === 'safe') return st.moves.length >= 4 && st.turn === 0 && st.phase === 'draw';
    return true;
  }
  function allow(i, tk) { var s = STEPS[i]; return !!(s && s.allow && s.allow.indexOf(tk) >= 0); }
  // The step to show after step i: skip past steps that are already done (never past an info step).
  function next(i, st) {
    while (i < STEPS.length && !STEPS[i].info && done(i, st)) i++;
    return i;
  }

  var L = { STEPS: STEPS, END: END, KEY: 'og.gin.learn.v1', deal: deal, replay: replay, think: think,
    done: done, ready: ready, allow: allow, next: next, cards: { king: KS, nine: NINE, seven: SEVEN, botKing: KC } };
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.GinLearn = L;
})(typeof self !== 'undefined' ? self : this);
