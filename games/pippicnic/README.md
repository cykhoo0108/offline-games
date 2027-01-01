# Pip Picnic

An ant colony colour puzzle. v1.304.0 (numbered tiles, limited look-ahead, slower tile-coloured ants carrying
pixels home); v5 (Retry confirm, screen-reader support, dark mode, random and daily picnics) since v1.303.0; v1.303.2 keeps the win/stuck buttons reachable and shows the queued reward card after the panel;
v4 (3-5 column queue, retuned levels) since v1.302.0; v3.1 (small trays, no numbers on tray tiles) since v1.290.0; v3
(grid tray, tray parts, 4 Worlds) since v1.287.0; v2 (tiles, active slots) since v1.276.0. Design, mocks and the
build report: `offline-apps-design/new-ideas/picnic/v3/` (v2 in `../v2/`).

## Rules

- A pixel picture of **blocks** sits on a picnic cloth, with an ant hill under it.
- The **tray** is a queue of 3-5 columns (one more than the level's slots, clamped to 3-5). The front tile of
  each column is face-up and tappable (dark ring) and shows its **ant count**. The next two tiles are small dimmed
  look-ahead tiles with their counts; any tiles behind those are hidden and replaced by a **+N** count. Tap a front
  tile: it takes a free **active slot**, and the next card in its column slides up at once. An empty column stays
  empty. There is no random draw: the queue is fixed by the level, so Hint and saved taps replay exactly.
- Every active tile, slot by slot, sends one ant to eat its colour's **open** block nearest the hill. A block is open
  when it touches the cloth rim or an eaten cell. The board is checked again after **every** eat. A tile whose blocks
  are walled in **waits** in its slot and starts the moment another colour opens a way. The tile in a slot counts its
  ants down and shows a progress bar; at 0 it leaves its slot.
- Per colour, the tiles' ants add up to the blocks exactly.
- Win: every block eaten. Stuck: no tap can be made (Slots are full: tap Retry). No Undo: Retry starts the level again.
  Retry asks before it wipes a level in progress (button and R key); a fresh or finished level restarts at once.
- Tray parts: **ice** (frozen until 2 tiles have been taken anywhere in the tray), **lock + key** (a lock on a front
  opens once its key card has left its column), **linked pair** (one double card: one tap takes both tiles, needs 2
  free slots), **extra slot** (a blanket card with no ants: tap it at the front for one more active slot for the rest
  of the level; it needs no free slot; at most 2 a level, never above 6 slots). Mystery tiles and rocks are gone:
  the face-down queue is the hidden information now.
- A tap made while ants walk acts at once. Effects off or reduced motion: a tap eats at once.
- Ants wear their tile's colour and walk at an ant's pace: each trip takes roughly 3-8 s at 1x. They carry each
  block home as a readable pixel in their jaws. A quiet chomp plays when an ant bites (the shared Sound effects
  setting). The 1x/2x button under the tray sets their speed (saved with the game). A win or loss hurries the last
  walk home into a 1 s finish; the rules never wait for the animation.

## Worlds, stars, save

24 levels in 4 Worlds of 6: Meadow (queue only), Beach (ice), Forest (lock + key, linked pairs), Night picnic
(extra slots and mixes). World 1 is open; World N+1 opens after 4 clears in World N; a World with a clear in it
stays open. Inside a World a level opens when the one before it is cleared.
Stars: 3 with no Hint, 2 with 1-2 Hints, 1 with more (best kept).

Save: `og.pippicnic.v3` = `{ done, stars, cur, moves (column taps of the level in play), hints, tray: 3, speed: 1|2 }`.
A save without `tray: 3` (made on the grid trays) keeps its clears and stars; the level in play restarts. A v2 save
moves over once: clears go to their new places (1-5 stay, Cupcake 6 -> 7, Donut 7 -> 13, Basket 8 -> 6) with 3 stars;
the level in play restarts. A v1 save goes through the same map. Stats: one record per level cleared (`pippicnic`).
The page follows the app's Auto / Light / Dark theme.

## Random and Daily

`logic/generate.js` builds a fresh level from one of the 24 pictures. It takes that level's winning card order and
runs it through the same column dealer as `tools/pippicnic-levels.js` (`PicnicGrid.deal`), then checks exact counts,
replays the dealt line and runs the solver before returning the level. So every deal is winnable by construction
and independently solver-checked. Random uses a fresh 32-bit seed; Daily uses FNV-1a of the local `YYYYMMDD` date
plus `PICNIC`, the same for everyone that day and offline. Generated games keep their own `{ kind, seed, date,
moves, hints }` in `gen` and never mark campaign levels done.

The page follows `js/theme.js` (Auto / Light / Dark). The board's cloth, ink and ants repaint on `themechange`;
tiles keep the fixed high-contrast palette. Screen readers get a board live region (blocks left after each tap),
only the usable front cards in the tab order (colour, ant count, column and cards behind in the name), look-ahead
labels with their ant counts, hidden "+N" counts, and slot progress bars plus a live announcement. The win card sits above the tray and lets taps through, and the zoom
button is in the page flow below the picture.

## Colours

One fixed palette for all levels (`tools/pippicnic-colors.js`): 13 colours, any two CIEDE2000 20+ apart (closest
Blue-Purple 21.2), at most 9 in a level. A letter is the same colour in every level. Pictures are drawn with their
own colours and mapped onto it by the level tool.

## Levels

`tools/pippicnic-plan.js` lists the 24 levels (picture, slots, tile count, parts, casual-bot band). Columns =
`clamp(slots + 1, 3, 5)`. `tools/pippicnic-levels.js` builds them: split colours into tiles, play out a winning
order with the real slots, then deal that order into the columns so every level is winnable by construction. Ice is
put on a front that is seen frozen; a lock is on a front with its key hidden deeper in another column. Each level
keeps its win `line` (column taps; Hint follows it while your taps do) and is checked with the solver.
`node tools/pippicnic-sim.js` prints the table and bot win rates; `tests/logic-pippicnic.test.js` checks every level:
exact counts, its parts, the solver and the line win, Hint wins, casual win % in band, colours apart. v1.303.0
retuned L4-L6 so casual difficulty rises through them (about 89%, 82%, 70%, then L7 about 73%).

## Files

| File | Job |
|---|---|
| `logic/grid.js` | The column queue, pure (`window.PicnicGrid`): parse, front cards, ice, locks, pairs, which columns can be tapped |
| `logic/picnic.js` | Rules, pure (`window.Picnic`): pick, settle, won, lost, solve, hint, bots |
| `logic/generate.js` | Seeded random and daily levels (`window.PicnicGenerate`): uses the shared column dealer, then solver-checks |
| `logic/progress.js` | Worlds, open levels, stars, the save and old-save moves (`window.PicnicProgress`) |
| `data/levels.js` | The 24 levels (`window.PicnicLevels`) |
| `ui/art.js` | Cloth, napkin, blocks, ant hill, ants, the tile ant; layers, only changed cells redrawn |
| `ui/fx.js` | One ant per eat along the real path, an ant's pace with 3-8 s trips; later picks join the live run; ant stamps; crumb pops |
| `ui/tray.js` | Active slots (with progress bars and locked spare slots) and the column queue (DOM) |
| `ui/play.js` | The play screen, keys (R, H) and the save |
| `ui/worlds.js` | The Worlds screen: 4 cards, a World's 6 levels |
| `ui/zoom.js` | Pinch / double-tap / + zoom, only when blocks show under 7 px |
| `css/base.css`, `css/board.css`, `css/tray.css`, `css/worlds.css` | Page, board and cards, slots and queue, Worlds |
