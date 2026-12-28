// The computer player runs here, so the page never freezes while it thinks.
// In: { id, moves: [[from, to], ...], level, fen?, ms? } (fen: a start other than the usual, for puzzles). Out: { id, m: [from, to] } (m null when there is no move).
importScripts('xiangqi.js');
self.onmessage = function (e) {
  var d = e.data || {}, st = Xiangqi.replay(d.moves, d.fen), r = Xiangqi.think(st, { level: d.level, ms: d.ms });
  self.postMessage({ id: d.id, m: r ? [r.f, r.t] : null, depth: r ? r.depth : 0 });
};
