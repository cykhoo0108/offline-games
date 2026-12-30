# Pip Picnic

An ant colony colour puzzle (v2 since v1.276.0; v1.265.0 was a 5-level test with one swarm a nest). Design, mocks
and the build report: `offline-apps-design/new-ideas/picnic/v2/`.

## Rules

- A pixel picture of **blocks** sits on a picnic cloth, with an ant hill under it.
- The **tray** holds tiles in 1-3 columns. A tile is a colour and a number of ants. Tap the **front** tile of a
  column: it takes a free **active slot** (3-4 a level).
- Every active tile, slot by slot, sends one ant to eat its colour's **open** block nearest the hill. A block is open
  when it touches the cloth rim or an eaten cell. Open blocks have a dark ring.
- The board is checked again after **every** eat. A tile whose blocks are walled in **waits** in its slot and starts
  the moment another colour opens a way. A tile at 0 leaves its slot.
- Per colour, the tile numbers add up to the blocks exactly.
- Win: every block eaten. Stuck: every slot waits and no tile can be placed (Slots are full: tap Retry). There is no Undo: Retry starts the level again.
- A tap made while ants walk acts at once: the tile takes its slot and its ants join the walking run (v1.279.0).
  Effects off or reduced motion: a tap eats at once.

## Levels

Big boards since v1.280.0: about 10x the blocks of v1.276.0, drawn by `tools/pippicnic-art.js` (our own art, the
same 8 pictures with shade, shine, spots and stripes as extra colours) and dealt into tiles by
`tools/pippicnic-levels.js` (a winning order played out with the real slots, dealt into the columns; levels 1-3 in
turn, so 1, 2, 1, 2 ... wins; later ones in runs, then the first seed whose casual-bot win % is in the band).

| # | Name | Board | Blocks | Tiles | Slots | Casual bot |
|---|---|---|---|---|---|---|
| 1 | Ice cream | 30x33 | 457 | 20 | 3 | 100% |
| 2 | Toadstool | 31x31 | 477 | 21 | 3 | 100% |
| 3 | Cherries | 33x33 | 471 | 21 | 3 | 100% |
| 4 | Melon | 40x25 | 772 | 27 | 3 | 88% |
| 5 | Big toadstool | 39x39 | 925 | 32 | 3 | 65% |
| 6 | Cupcake | 39x41 | 914 | 28 | 3 | 53% |
| 7 | Donut | 40x40 | 1208 | 31 | 4 | 41% |
| 8 | Basket | 40x40 | 1252 | 39 | 4 | 50% |

Basket has an ink line round everything: it walls the whole picture in, so ink tiles must go first and a food tile
placed early waits and holds its slot (the trap). `node tools/pippicnic-sim.js` prints the table;
`tests/logic-pippicnic.test.js` keeps each level solvable and its casual win % in a band;
`tools/pippicnic-perf.js` measures frame time in Chromium with the CPU slowed 4x.

## Files

| File | Job |
|---|---|
| `logic/picnic.js` | Rules, pure (`window.Picnic`): pick, settle, open, won, lost, solve, hint, bots |
| `data/levels.js` | The 8 levels (`window.PicnicLevels`) |
| `ui/art.js` | Cloth, napkin, blocks, ant hill, ants, the tile ant; the cloth and the picture are kept in layers (only changed cells redrawn) |
| `ui/fx.js` | One ant per eat along the real path (one kept walk per run); a later pick joins the live run (`Ants.add`); a swarm of ant stamps, at most 90 drawn; crumb pops |
| `ui/tray.js` | Active slots and the tray (DOM) |
| `ui/play.js` | The screen, keys (1-3, R, H) and the save |
| `ui/zoom.js` | Pinch / double-tap / + zoom, only when blocks show under 7 px |
| `css/base.css`, `css/board.css`, `css/tray.css` | Page, board and cards, slots and tray |

Save: `og.pippicnic.v2` = `{ at, done, cur, moves }` (the column taps of the level in play are replayed on load).
A v1 save (`og.pippicnic.v1`) moves over once: cleared pictures stay cleared (old 4 -> 5, old 5 -> 6).
Stats: one record per level cleared (`pippicnic`). Light only.
