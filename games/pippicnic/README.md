# Pip Picnic

An ant colony colour puzzle. v3.1 (small trays, no numbers on tray tiles) since v1.290.0; v3 (grid tray, tray parts, 4 Worlds) since v1.287.0; v2 (tiles, active slots) since
v1.276.0. Design, mocks and the build report: `offline-apps-design/new-ideas/picnic/v3/` (v2 in `../v2/`).

## Rules

- A pixel picture of **blocks** sits on a picnic cloth, with an ant hill under it.
- The **tray** is one grid of tiles under the active slots. A tile is a colour (its ants are not shown in the tray). A tile is
  **open** (dark ring) when it is in the top row, or next to an empty cell that links to the top row through empty
  cells. Tap an open tile: it takes a free **active slot** (3-4 a level). Its cell empties, which can open the tiles
  behind it. Closed tiles are dimmed and still show colour.
- Every active tile, slot by slot, sends one ant to eat its colour's **open** block nearest the hill. A block is open
  when it touches the cloth rim or an eaten cell. The board is checked again after **every** eat. A tile whose blocks
  are walled in **waits** in its slot and starts the moment another colour opens a way. The tile in a slot counts its ants down; at 0 it leaves its slot.
- Per colour, the tiles' ants add up to the blocks exactly.
- Tray size: 5x5. Only a walled level (rocks + holes at least 30% of the grid) is bigger: 6 wide, 8-10 rows, so a
  tile stays 44 px or more at 320 wide. Walled: 9 Strawberry, 11 Hot dog, 18 Bumble bee, 21 Cheese, 24 Honey jar.
- Win: every block eaten. Stuck: no tap can be made (Slots are full: tap Retry). No Undo: Retry starts the level again.
- Tray parts: **rock** (never opens, a wall), **mystery** (`?` until open), **ice** (thaws once 2 tiles next to it are
  taken), **lock + key** (a lock opens once the tile with its key shape has left the tray), **linked pair** (one tap
  takes both, needs 2 free slots), **extra slot** (a blanket tile with no ants: tap it when open for one more active
  slot for the rest of the level; it needs no free slot; at most 2 a level, never above 6 slots).
- A tap made while ants walk acts at once. Effects off or reduced motion: a tap eats at once.
- Ants walk at a steady 12 cells/s and carry each block home in their jaws. A quiet chomp plays when an ant bites
  (the shared Sound effects setting). The 1x/2x button under the tray sets their speed (saved with the game). A win or loss
  hurries the last walk home into a 1 s finish; the rules never wait for the animation.

## Worlds, stars, save

24 levels in 4 Worlds of 6: Meadow (the 8 old pictures' first 6, grid tray only), Beach (rock, mystery, ice), Forest
(lock + key, linked pairs), Night picnic (extra slot, mixes). World 1 is open; World N+1 opens after 4 clears in
World N; a World with a clear in it stays open. Inside a World a level opens when the one before it is cleared.
Stars: 3 with no Hint, 2 with 1-2 Hints, 1 with more (best kept).

Save: `og.pippicnic.v3` = `{ done, stars, cur, moves (cell taps of the level in play), hints, tray: 2, speed: 1|2 }`. A save
without `tray: 2` (made on the v1.287.0 trays) keeps its clears and stars; the level in play restarts. A v2 save moves over
once: clears go to their new places (1-5 stay, Cupcake 6 -> 7, Donut 7 -> 13, Basket 8 -> 6) with 3 stars; the level
in play restarts. A v1 save goes through the same map. Stats: one record per level cleared (`pippicnic`). Light only.

## Colours

One fixed palette for all levels (`tools/pippicnic-colors.js`): 13 colours, any two CIEDE2000 20+ apart (closest
Blue-Purple 21.2), at most 9 in a level. A letter is the same colour in every level. Pictures are drawn with their
own colours and mapped onto it by the level tool.

## Levels

`tools/pippicnic-plan.js` lists the 24 levels (picture, grid, shape, slots, parts, casual-bot band).
`tools/pippicnic-levels.js` builds them: split colours into tiles, play out a winning order with the real slots,
then peel the grid so each tap of that order is open when needed; harder levels leave the top rows to late tiles
(tempting tiles that wait and hold a slot) and use fewer, bigger tiles. Each level keeps its win `line` (Hint follows
it while your taps do). `node tools/pippicnic-sim.js` prints the table; `tests/logic-pippicnic.test.js` checks every
level: exact counts, its parts, the line wins, Hint wins, casual win % in band, colours apart.

## Files

| File | Job |
|---|---|
| `logic/grid.js` | The grid tray, pure (`window.PicnicGrid`): parse, open cells, ice, locks, pairs, which taps can be made |
| `logic/picnic.js` | Rules, pure (`window.Picnic`): pick, settle, won, lost, solve, hint, bots |
| `logic/progress.js` | Worlds, open levels, stars, the save and old-save moves (`window.PicnicProgress`) |
| `data/levels.js` | The 24 levels (`window.PicnicLevels`) |
| `ui/art.js` | Cloth, napkin, blocks, ant hill, ants, the tile ant; layers, only changed cells redrawn |
| `ui/fx.js` | One ant per eat along the real path, at a steady 12 cells/s; later picks join the live run; ant stamps; crumb pops |
| `ui/tray.js` | Active slots (with locked spare slots) and the grid tray (DOM) |
| `ui/play.js` | The play screen, keys (R, H) and the save |
| `ui/worlds.js` | The Worlds screen: 4 cards, a World's 6 levels |
| `ui/zoom.js` | Pinch / double-tap / + zoom, only when blocks show under 7 px |
| `css/base.css`, `css/board.css`, `css/tray.css`, `css/worlds.css` | Page, board and cards, slots and grid, Worlds |
