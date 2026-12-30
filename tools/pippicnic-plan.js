// Pip Picnic level plan (v3.1, small tray): 4 Worlds of 6, the picture, grid size and shape, slots, tray parts and
// the casual-bot band. Dev-only, read by tools/pippicnic-levels.js. parts: rock, mys (mystery covers), ice, lock
// (lock + key pairs), pair (linked pairs), extra (extra slots).
// Tray size rule (owner, v1.290.0): the tray is 5x5. Only a walled level (rocks + holes at least 30% of the grid)
// is bigger, with 2-3 slots (corridors leave few choices, so fewer slots keep it a test): 6 wide (so a tile stays 44 px or more at 320 wide) and 8-10 rows. A 5x5 tray keeps walls under 30%
// (at most 7 of 25). tools/pippicnic-levels.js builds to this rule and tests/logic-pippicnic.test.js checks it.
'use strict';
const WALL = 0.3;
const L = (id, world, pic, name, grid, shape, slots, parts, band, tip, more) => Object.assign({ id, world, pic, name, grid, shape, slots, parts, band, tip }, more || {});
module.exports = [
  // World 1 Meadow: the old pictures, the grid tray alone
  L(1, 1, 'icecream', 'Ice cream', [5, 5], 'full', 3, {}, [0.97, 1], 'Tap a tile in the top row. It takes a free slot and its ants eat its colour.'),
  L(2, 1, 'toadstool', 'Toadstool', [5, 5], 'notch', 3, {}, [0.97, 1], 'Taking a tile opens the one under it. Dim tiles are closed for now.'),
  L(3, 1, 'cherries', 'Cherries', [5, 5], 'gaps', 3, {}, [0.97, 1], 'A tile whose blocks are walled in waits in its slot, then eats once a way opens.'),
  L(4, 1, 'melon', 'Melon', [5, 5], 'arch', 3, {}, [0.72, 0.94], 'Layers: rind, pith, flesh, seeds. Dig down for the colour you need next.', { dig0: 0.2 }),
  L(5, 1, 'bigtoadstool', 'Big toadstool', [5, 5], 'notch', 3, {}, [0.58, 0.8], 'Top-row tiles tempt you. A tile that waits holds its slot.', { dig0: 0.3 }),
  L(6, 1, 'basket', 'Basket', [5, 5], 'full', 4, {}, [0.45, 0.65], 'Ink walls everything in. Ink goes first.', { dig0: 0.3 }),
  // World 2 Beach: rock, mystery, ice
  L(7, 2, 'cupcake', 'Cupcake', [5, 5], 'notch', 3, {}, [0.82, 0.98], 'Look down the grid before you tap.'),
  L(8, 2, 'lemonade', 'Lemonade', [5, 5], 'full', 3, { rock: 3 }, [0.75, 0.94], 'Rocks never move. Dig around them.'),
  L(9, 2, 'strawberry', 'Strawberry', [6, 8], 'full', 2, { rock: 15 }, [0.65, 0.86], 'Rocks wall paths in the tray. Plan which tile opens next.', { dig0: 0.2 }),
  L(10, 2, 'sandwich', 'Sandwich', [5, 5], 'full', 3, { rock: 2, mys: 5 }, [0.58, 0.8], 'A ? tile shows its colour once it opens.', { dig0: 0.2 }),
  L(11, 2, 'hotdog', 'Hot dog', [6, 8], 'waist', 2, { rock: 10, mys: 6 }, [0.5, 0.72], 'Mystery and rocks. Keep a slot free for a surprise.', { dig0: 0.3 }),
  L(12, 2, 'kite', 'Kite', [5, 5], 'full', 3, { rock: 2, ice: 3 }, [0.42, 0.62], 'Ice thaws once 2 tiles next to it are taken.', { dig0: 0.3 }),
  // World 3 Forest: lock + key, linked pairs
  L(13, 3, 'donut', 'Donut', [5, 5], 'heart', 4, {}, [0.75, 0.94], 'The jam sits in the hole. Open the dough first.'),
  L(14, 3, 'pear', 'Pear', [5, 5], 'full', 2, { lock: 1, rock: 1 }, [0.68, 0.88], 'A lock opens once the tile with its key has left the tray.', { dig0: 0.2 }),
  L(15, 3, 'apple', 'Apple', [5, 5], 'full', 3, { lock: 2, ice: 2 }, [0.6, 0.8], 'Two locks, two keys. Match the shapes.', { dig0: 0.2 }),
  L(16, 3, 'ladybug', 'Ladybug', [5, 5], 'full', 2, { pair: 2, rock: 1 }, [0.55, 0.76], 'Linked tiles go together: one tap, two slots.', { dig0: 0.2 }),
  L(17, 3, 'pretzel', 'Pretzel', [5, 5], 'full', 3, { pair: 2, mys: 5 }, [0.48, 0.68], 'Keep 2 slots free when you want a linked pair.', { dig0: 0.3 }),
  L(18, 3, 'bee', 'Bumble bee', [6, 9], 'gaps', 2, { lock: 1, pair: 2, rock: 13 }, [0.42, 0.6], 'Locks, chains and rocks. Find the key first.', { dig0: 0.3 }),
  // World 4 Night picnic: extra slot, then mixes
  L(19, 4, 'teapot', 'Teapot', [5, 5], 'full', 2, { extra: 1, rock: 1 }, [0.75, 0.92], 'The blanket tile is a spare slot. Tap it when it opens.', { dig0: 0.2 }),
  L(20, 4, 'pieslice', 'Pie slice', [5, 5], 'full', 3, { extra: 1, ice: 3 }, [0.62, 0.82], 'Reach the blanket early. A fourth slot makes room.', { dig0: 0.2 }),
  L(21, 4, 'cheese', 'Cheese', [6, 8], 'arch', 3, { pair: 2, rock: 11 }, [0.55, 0.74], 'Chains and rocks. Count your free slots.', { dig0: 0.3 }),
  L(22, 4, 'lollipop', 'Lollipop', [5, 5], 'full', 3, { extra: 1, mys: 5, lock: 1 }, [0.48, 0.66], 'A lock, a key and hidden tiles. The blanket helps.', { dig0: 0.3 }),
  L(23, 4, 'cookie', 'Cookie', [5, 5], 'full', 3, { pair: 2, lock: 1, ice: 2 }, [0.42, 0.6], 'Ice, a lock and chains. Think two taps ahead.', { dig0: 0.3 }),
  L(24, 4, 'honeyjar', 'Honey jar', [6, 10], 'gaps', 3, { extra: 2, pair: 2, lock: 1, rock: 16 }, [0.38, 0.56], 'The last picnic. Every part at once.', { dig0: 0.3 })
];
module.exports.WALL = WALL;
// Walls of a built grid (cell values: 0 a cell, -1 no cell, -2 rock) and whether its size keeps the rule.
module.exports.sizeOk = function (w, h, walls) {
  const big = walls >= WALL * w * h;
  return big ? w === 6 && h >= 8 && h <= 10 : w === 5 && h === 5;
};
