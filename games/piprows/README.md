# Pip Rows

Our own roll-and-cross dice game (v1.235.0). Design and mocks: `offline-apps-design/new-ideas/rows/` (NOTES.md,
static and animated mocks, build shots in `build/`).

## Rules

- 6 dice: 2 white, 4 colour (Berry, Sun, Leaf, Sky). Berry and Sun run 2 to 12; Leaf and Sky 12 to 2. Each row has
  a shape mark (dot, triangle, diamond, square), so colour is never the only sign.
- Step 1: the white sum. Anyone may cross it in one row (the phone goes round: after the roller, the roller last).
- Step 2: the roller only, one white + one colour die in that colour's row. Optional.
- Left to right only: boxes you jump over are gone.
- The roller who crosses nothing takes a miss (−5).
- The last box (12, or 2) needs 5 crosses in its row. It locks the row: +1 cross, the die leaves, nobody crosses it
  again. Locks made in step 1 apply before step 2; two sheets may lock the same row on one white roll.
- The game ends at 2 locked rows or 4 misses on one sheet. Row points n(n+1)/2; total = rows − 5 × misses.
  A tie on points goes to fewer misses, else the place is shared (a shared first place counts as a win in Stats).

## Files

| File | Job |
|---|---|
| `piprows.js` | Rules, pure: codes, daily, dice of turn n (seed + n only), steps, locks, end, scores, save check |
| `piprows-bot.js` | Pip bots Easy / Fair / Sharp and `casual` (for sims): human-like (cross worth, miss fear, slips, noise) |
| `ui/core.js` | State `PipRowsUI.S`, save `og.piprows.v1`, settings `og.piprows.settings`, drawing (dice, sheet, players) |
| `ui/setup.js` | Setup: Solo vs computer (1-3 bots, skill) or Pass the phone (2-5 names), Daily, Enter a code, How to play |
| `ui/play.js` | The turn flow: bots act at once, people are asked; row tap snaps to the nearest lit box; Undo; cover |
| `ui/end.js` | End screen, row table, Stats.record (`piprows`, level = skill or `table`) |
| `piprows-fx.js` | Dice tumble, pencil X, +n, LOCKED stamp, shake; off with Effects or reduced motion |
| `ui/start.js` | Opens the saved game or the setup |
| `css/base.css`, `css/sheet.css`, `css/end.css` | Row colours (light + dark), setup; tray and sheet; notes, cover, end, effects |

## Bots

`node tools/piprows-sim.js 300 easy,casual --swap` (seeded; `--swap` turns the seats round). 1 v 1, 600 games:

| Seats | Win % | Score |
|---|---|---|
| Easy vs casual | 24 / 76 | 44 / 62 |
| Fair vs casual | 50 / 50 | 65 / 65 |
| Sharp vs casual | 70 / 30 | 79 / 64 |

Tests: `tests/logic-piprows.test.js`, `tests/e2e-piprows.js` (390 + 320, light + dark, solo, pass the phone, miss, lock,
daily, codes, peek, keys, reload, offline, 0 outside requests).
