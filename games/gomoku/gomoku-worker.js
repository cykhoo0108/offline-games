// The computer player runs here, so the page never freezes while it thinks.
// In: { id, moves: [i, ...], level, rule }. Out: { id, i } (i -1 when there is no move).
importScripts('renju.js', 'gomoku.js', 'gomoku-ai.js');
self.onmessage = function (e) {
  var d = e.data || {}, st = Gomoku.replay(d.moves, d.rule), r = GomokuAI.think(st, { level: d.level });
  self.postMessage({ id: d.id, i: r ? r.i : -1 });
};
