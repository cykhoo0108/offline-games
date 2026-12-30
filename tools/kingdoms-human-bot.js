// Map Rivals: a human-like bot for tuning the computer player. Dev-only, not shipped.
// A casual player: plays the same fair game (only what it sees), plans one step at a time,
// forgets a unit now and then (15%), makes a random legal move or buy on 15% of steps, attacks
// only when it looks clearly good, picks rewards and unit types without much thought, and does
// not know the capitals are point-symmetric. Used by tools/kingdoms-ai-sim.js and the tests.
const AI = require('../games/kingdoms/kingdoms-ai.js');

const HUMAN = { mistake: 0.15, idle: 0.15, attackFull: true, atkMin: 1.5, harvest: 0.85, research: 0.8, extra: 1,
  defend: true, mirror: false, push: 12, retreat: 3, smart: false, maxUnits: 6 };

module.exports = {
  PROFILE: HUMAN,
  next: (st, rnd, ctx) => AI.next(st, HUMAN, rnd, ctx),
  playTurn: (st, rnd, ctx) => AI.playTurn(st, HUMAN, rnd, ctx)
};
