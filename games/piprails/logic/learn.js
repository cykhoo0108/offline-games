// Pip Rails: Learn to play, the steps. Pure logic (no DOM), loaded by the page (ui/learn.js shows it) and by
// tests/logic-piprails-learn.test.js. One learner round on Malaysia, Solo, purple pencil, three Local cards in a
// fixed order (Wau, Ketupat, Bunga Raya). Every legal choice still leaves a stop for the next card.
(function (root) {
  'use strict';
  var R = typeof module !== 'undefined' && module.exports ? require('./map.js') : root.Rails;
  var L = {};
  L.KEY = 'og.piprails.learn.v1';   // set once the player has finished or skipped the lesson (or the offer)
  L.MAP = 'my';
  L.PEN = 'purple';
  L.CARDS = ['Lw', 'Lk', 'Lb'];

  // The lesson game: the shape of a Solo game (ui/setup.js), never saved (G.lesson) or counted (G.recorded).
  // The caller puts L.MAP in play first (R.use, or U.useMap on the page).
  L.game = function (now) {
    var rest = R.CARDS.map(function (c) { return c.id; }).filter(function (id) { return L.CARDS.indexOf(id) < 0; });
    var H = { v: 1, map: R.MAP_ID, round: 0, deck: L.CARDS.concat(rest), n: 0, over: false };
    return { v: 1, map: R.MAP_ID, role: 'solo', first: L.PEN, goalsOn: false, goals: [], board: false,
      sheet: R.newSheet(L.PEN, []), host: H, start: now || 0, recorded: true, scores: [], lesson: true };
  };

  // Where the lesson is, from the sheet: 2 a stretch drawn, +1 while a card is in play. 6: all three drawn.
  L.stage = function (S) { return S.lines[0].length * 2 + (S.card ? 1 : 0); };
  L.DONE = 6;
  // A card passed with Skip (spent but no stretch for it): the page takes it back.
  L.skipped = function (S) { return !S.card && S.spent.length > S.lines[0].length; };

  // Each step: say (the bubble), at (the stage it is for), ring ('start' stop, 'flip' button, 'stop' to reach,
  // 'lines' the line score) and next (read it, then Next) or a wait for the stage to move on.
  L.STEPS = [
    { at: 0, ring: 'start', next: true, say: 'This is your map. Your line starts at the ringed stop.' },
    { at: 0, ring: 'flip', say: 'Tap Flip to turn over a card.' },
    { at: 1, ring: 'stop', say: 'This card shows a Wau kite. Tap the ringed Wau stop.' },
    { at: 2, ring: 'flip', say: 'Nice! Each card adds one stretch of track. Tap Flip.' },
    { at: 3, ring: 'stop', say: 'A Ketupat card. Go on from the end of your line.' },
    { at: 4, ring: 'lines', next: true, say: 'Your line scores points here. More places, more points.' },
    { at: 4, ring: 'flip', say: 'One more card. Tap Flip.' },
    { at: 5, ring: 'stop', say: 'Draw to a Bunga Raya stop to end the lesson.' }
  ];
  L.PREVIEW = 'Good! Tap the same stop again to draw it.';
  L.count = function (i) { return 'Step ' + (i + 1) + ' of ' + L.STEPS.length; };
  // The step for a stage: stay on step cur while it is for this stage; going on, the first step for it; back
  // (Undo), the last one (its Next was read already). L.STEPS.length means the lesson is done.
  L.stepAt = function (stage, cur) {
    if (stage >= L.DONE) return L.STEPS.length;
    if (cur >= 0 && cur < L.STEPS.length && L.STEPS[cur].at === stage) return cur;
    var back = cur >= 0 && cur < L.STEPS.length && L.STEPS[cur].at > stage, got = 0;
    for (var i = 0; i < L.STEPS.length; i++) if (L.STEPS[i].at === stage) { got = i; if (!back) break; }
    return got;
  };
  // The stop to ring: the reachable stop with the card's own shape (else the first reachable one).
  L.target = function (S) {
    var ms = R.moves(S), c = S.card && R.card(S.card);
    if (!ms.length) return -1;
    var m = ms.filter(function (x) { return c && R.MAP.stops[x.to].sym === c.t; })[0] || ms[0];
    return m.to;
  };
  L.END = 'You\u2019re ready!';
  L.endSay = function (S) {
    var pts = R.lineScore ? R.lineScore(S.lines[0]).total : 0;
    return 'Your line scored ' + pts + ' points. A real round ends after 5 red Express cards.';
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.RailsLearn = L;
})(typeof window !== 'undefined' ? window : globalThis);
