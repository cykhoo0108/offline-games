// Pip Rows bot sims (dev only). Seats by skill; each game a seeded code, so the numbers repeat.
//   node tools/piprows-sim.js [games=500] [seats=easy,casual] [--swap]
// --swap plays each code twice with the seats turned round, so who rolls first evens out.
// Prints one line a seat: win % (a shared first place counts half), average score, misses; then turns and endings.
'use strict';
const R = require('../games/piprows/piprows.js');
const B = require('../games/piprows/piprows-bot.js');

function play(seed, seats) {
  const G = R.newGame(R.formatCode(seed), seats.map((s, i) => ({ name: 'S' + i, bot: s === 'casual' ? 'fair' : s })));
  let guard = 0;
  while (!G.over && guard++ < 400) {
    R.startTurn(G);
    B.autoTurn(G, (i) => seats[i], (i) => R.rng(seed, G.n, 100 + i));
  }
  return G;
}

function main() {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const swap = process.argv.includes('--swap');
  const N = +(args[0] || 500), seats = (args[1] || 'easy,casual').split(',');
  const res = seats.map(() => ({ win: 0, score: 0, miss: 0 }));
  let games = 0, turns = 0;
  const why = { locks: 0, misses: 0 };
  for (let s = 0; s < N; s++) {
    const orders = swap ? [seats.map((_, i) => i), seats.map((_, i) => (i + 1) % seats.length)] : [seats.map((_, i) => i)];
    for (const ord of orders) {
      const G = play(s * 7 + 1, ord.map((i) => seats[i]));
      const win = R.winners(G);
      ord.forEach((si, seat) => {
        if (win.indexOf(seat) >= 0) res[si].win += 1 / win.length;
        res[si].score += R.score(G.players[seat]);
        res[si].miss += G.players[seat].miss;
      });
      games++; turns += G.n + 1; why[R.endReason(G)]++;
    }
  }
  seats.forEach((sk, i) => console.log(`${('seat ' + i + ' ' + sk).padEnd(16)} win ${(100 * res[i].win / games).toFixed(1).padStart(5)}%  score ${(res[i].score / games).toFixed(1).padStart(5)}  misses ${(res[i].miss / games).toFixed(2)}`));
  console.log(`games ${games}  turns ${(turns / games).toFixed(1)}  end by locks ${(100 * why.locks / games).toFixed(0)}%  by misses ${(100 * why.misses / games).toFixed(0)}%`);
}
if (require.main === module) main();
module.exports = { play, main };
