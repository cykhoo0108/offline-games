// The computer player runs here, so the page never freezes while it thinks.
// In: { id, start, moves: [tokens], level, ms? } (ms: a time cap, for the puzzles' answer to a wrong move). Out: { id, tk } (tk null when there is no move).
importScripts('chess.js');
self.onmessage = function (e) {
  var d = e.data || {}, g = Chess.replay(d.start, d.moves), r = Chess.think(g, { level: d.level, ms: d.ms });
  self.postMessage({ id: d.id, tk: r ? r.tk : null, depth: r ? r.depth : 0 });
};
