// Pip Picnic level plan (v4, column queue): 4 Worlds of 6, the picture, slots, tile count, tray parts and the
// casual-bot band. Dev-only, read by tools/pippicnic-levels.js. parts: ice (frozen fronts), lock (lock + key pairs),
// pair (linked pairs, one double card), extra (extra slots). Mystery and rocks are gone with the grid tray.
// Columns = clamp(slots + 1, 3, 5): one more visible front than the player has slots. The generator deals each
// level's winning order round-robin into that many columns, so every level is winnable by construction; the tests
// also run the solver on all 24.
'use strict';
const L = (id, world, pic, name, slots, tiles, parts, band, tip, more) => Object.assign({ id, world, pic, name, slots, tiles, parts, band, tip }, more || {});
const columns = (slots) => Math.max(3, Math.min(5, slots + 1));
module.exports = [
  // World 1 Meadow: the queue on its own, learning to read the fronts
  L(1, 1, 'icecream', 'Ice cream', 3, 22, {}, [0.97, 1], 'Tap a front tile: it takes a free slot and its ants eat its colour. The next tile slides up.'),
  L(2, 1, 'toadstool', 'Toadstool', 3, 24, {}, [0.94, 1], 'Each column shows only its front tile. The rest wait face-down.'),
  L(3, 1, 'cherries', 'Cherries', 3, 24, {}, [0.92, 1], 'A tile whose blocks are walled in waits in its slot, then eats once a way opens.'),
  L(4, 1, 'melon', 'Melon', 3, 26, {}, [0.86, 0.94], 'Layers: rind, pith, flesh, seeds. Dig down for the colour you need next.'),
  L(5, 1, 'bigtoadstool', 'Big toadstool', 3, 28, {}, [0.76, 0.88], 'A tempting front tile that waits holds its slot. Think before you tap.'),
  L(6, 1, 'basket', 'Basket', 3, 30, {}, [0.65, 0.75], 'Ink walls everything in. Ink goes first.'),
  // World 2 Beach: ice, and fewer columns on the rocky pictures
  L(7, 2, 'cupcake', 'Cupcake', 3, 24, {}, [0.68, 0.74], 'Look at every front before you tap.'),
  L(8, 2, 'lemonade', 'Lemonade', 3, 26, { ice: 2 }, [0.62, 0.76], 'Ice melts once 2 tiles have been taken from the tray.'),
  L(9, 2, 'strawberry', 'Strawberry', 2, 30, { ice: 2 }, [0.58, 0.74], 'Three columns: every front counts. Ice melts after two picks.'),
  L(10, 2, 'sandwich', 'Sandwich', 3, 28, { ice: 3 }, [0.55, 0.75], 'Frozen fronts melt after two tiles have been taken. Keep a slot free.'),
  L(11, 2, 'hotdog', 'Hot dog', 2, 32, { ice: 2 }, [0.58, 0.72], 'Three columns and ice. A waiting tile holds one of only two slots.'),
  L(12, 2, 'kite', 'Kite', 3, 30, { ice: 3 }, [0.5, 0.68], 'Frozen fronts melt after two tiles have been taken.'),
  // World 3 Forest: lock + key, linked pairs
  L(13, 3, 'donut', 'Donut', 4, 26, {}, [0.45, 0.62], 'Five columns and four slots. The jam sits in the hole.'),
  L(14, 3, 'pear', 'Pear', 2, 28, { lock: 1 }, [0.46, 0.62], 'A lock opens once the tile with its key shape has left its column.'),
  L(15, 3, 'apple', 'Apple', 3, 30, { lock: 2, ice: 1 }, [0.42, 0.5], 'Two locks, two keys. Match the shapes.'),
  L(16, 3, 'ladybug', 'Ladybug', 2, 32, { pair: 2 }, [0.36, 0.52], 'A linked pair is one card: one tap, two slots.'),
  L(17, 3, 'pretzel', 'Pretzel', 2, 36, { pair: 2, ice: 2 }, [0.36, 0.52], 'Keep 2 slots free when you want a linked pair.'),
  L(18, 3, 'bee', 'Bumble bee', 2, 36, { lock: 1, pair: 2, ice: 1 }, [0.33, 0.49], 'Locks, chains and ice. Find the key first.'),
  // World 4 Night picnic: extra slot, then mixes
  L(19, 4, 'teapot', 'Teapot', 2, 35, { ice: 1 }, [0.46, 0.55], 'Night picnic. Ice, two slots and a long queue: pick the fronts with care.'),
  L(20, 4, 'pieslice', 'Pie slice', 2, 35, { extra: 1, ice: 2 }, [0.4, 0.56], 'Reach the blanket early. A fourth slot makes room.'),
  L(21, 4, 'cheese', 'Cheese', 3, 34, { pair: 2, ice: 2 }, [0.36, 0.52], 'Chains and ice. Count your free slots.'),
  L(22, 4, 'lollipop', 'Lollipop', 3, 45, { extra: 1, lock: 1, ice: 2 }, [0.28, 0.34], 'A lock, a key and ice. The blanket helps.'),
  L(23, 4, 'cookie', 'Cookie', 3, 36, { pair: 2, lock: 1, ice: 2 }, [0.28, 0.48], 'Ice, a lock and chains. Think two taps ahead.'),
  L(24, 4, 'honeyjar', 'Honey jar', 2, 45, { extra: 1, pair: 2, lock: 1, ice: 1 }, [0.25, 0.4], 'The last picnic. Every part at once.')
];
module.exports.columns = columns;