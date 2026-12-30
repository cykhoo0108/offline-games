# Pip Picnic

An ant colony colour puzzle (v2 since v1.276.0; v1.265.0 was a 5-level test with one swarm a nest). Design, mocks
and the build report: `offline-apps-design/new-ideas/picnic/v2/`.

## Rules

- A pixel picture of **blocks** sits on a picnic cloth, with an ant hill under it.
- The **tray** holds tiles in 1-3 columns. A tile is a colour and a number of ants. Tap the **front** tile of a
  column: it takes a free **active slot** (2-6 a level).
- Every active tile, slot by slot, sends one ant to eat its colour's **open** block nearest the hill. A block is open
  when it touches the cloth rim or an eaten cell. Open blocks have a dark ring.
- The board is checked again after **every** eat. A tile whose blocks are walled in **waits** in its slot and starts
  the moment another colour opens a way. A tile at 0 leaves its slot.
- Per colour, the tile numbers add up to the blocks exactly.
- Win: every block eaten. Stuck: every slot waits and no tile can be placed (Slots are full: tap Retry). There is no Undo: Retry starts the level again.
- A tap made while ants walk acts at once: the tile takes its slot and its ants join the walking run (v1.279.0).
  Effects off or reduced motion: a tap eats at once.

## Levels

| # | Name | Slots | Picture | Casual bot |
|---|---|---|---|---|
| 1 | Ice cream | 3 | Nonogram N10-0020 | 100% |
| 2 | Toadstool | 3 | Nonogram N10-0007 | 100% |
| 3 | Cherries | 2 | Nonogram N10-0019 | 100% |
| 4 | Melon | 3 | new | 80% |
| 5 | Big toadstool | 3 | Nonogram N15-0010 | 59% |
| 6 | Cupcake | 4 | Nonogram N15-0011 | 61% |
| 7 | Donut | 5 | new | 45% |
| 8 | Basket | 6 | new | 42% |

`node tools/pippicnic-sim.js` prints the table (winning tap orders, random / casual / careful bots).
`tests/logic-pippicnic.test.js` keeps each level solvable and its casual win % in a band.

## Files

| File | Job |
|---|---|
| `logic/picnic.js` | Rules, pure (`window.Picnic`): pick, settle, open, won, lost, solve, hint, bots |
| `data/levels.js` | The 8 levels (`window.PicnicLevels`) |
| `ui/art.js` | Cloth, napkin, blocks, ant hill, ants, the tile ant |
| `ui/fx.js` | One ant per eat along the real path; a later pick joins the live run (`Ants.add`); crumb pops |
| `ui/tray.js` | Active slots and the tray (DOM) |
| `ui/play.js` | The screen, keys (1-3, R, H) and the save |
| `css/base.css`, `css/board.css`, `css/tray.css` | Page, board and cards, slots and tray |

Save: `og.pippicnic.v2` = `{ at, done, cur, moves }` (the column taps of the level in play are replayed on load).
A v1 save (`og.pippicnic.v1`) moves over once: cleared pictures stay cleared (old 4 -> 5, old 5 -> 6).
Stats: one record per level cleared (`pippicnic`). Light only.
