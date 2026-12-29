# Pip Picnic

An ant-swarm colour order puzzle (v1.265.0, a 5-level test build). Design and mocks:
`offline-apps-design/new-ideas/picnic/` (DESIGN.md, static.html, anim.html).

## Rules

- A pixel picture sits on a picnic cloth. Each colour has an ant nest under the picture.
- Tap a nest: its ants start at the nest, walk the cloth, go through empty cells and their own colour only, and eat
  every pixel of that colour they can reach.
- Each nest sends **one swarm**. A tap that can reach nothing is refused and costs nothing.
- Pixels of a colour that were walled in when its swarm went out stay as crumbs: the board is **stuck**
  (Undo or Retry).
- Eat every pixel to clear the level. No timer, no move count.

## Levels

Pictures from Nonogram (`games/nonogram/pictures.js`), coloured by part:

| # | Name | Nonogram | Colours |
|---|---|---|---|
| 1 | Ice cream | N10-0020 | Pink, Cone |
| 2 | Toadstool | N10-0007 | Red, Cream, Stalk |
| 3 | Cherries | N10-0019 | Leaf, Twig, Cherry, Shine |
| 4 | Big toadstool | N15-0010 | Red, Spots, Gills, Stalk, Grass |
| 5 | Cupcake | N15-0011 | Cherry, Icing, Bands, Case, Cream |

`tests/logic-pippicnic.test.js` runs the solver over all five: each can be won, 1-2 cannot be lost, 3-5 have
losing orders.

## Files

| File | Job |
|---|---|
| `logic/picnic.js` | Rules, pure (`window.Picnic`): reach, tap, won, lost, stranded, solve, hint |
| `data/levels.js` | The 5 levels (`window.PicnicLevels`) |
| `ui/art.js` | Cloth, napkin, pixels, ants, nest SVG |
| `ui/fx.js` | A swarm's walk along the real paths; crumb pops |
| `ui/play.js` | The screen, keys (1-5, U, R, H) and the save |
| `css/base.css`, `css/board.css` | Page and board styles |

Save: `og.pippicnic.v1` = `{ at, done, cur, taps }` (the taps of the level in play are replayed on load).
Stats: one record per level cleared (`pippicnic`). Light only.
