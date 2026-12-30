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

## At a table (v1.242.0)

Every person on their own phone; one phone shows the dice. Design and mocks: `offline-apps-design/new-ideas/rows/HOSTPLAYER.md`,
`hostplayer/` (static, animated, build shots). Nothing talks to anything: `PipRows.roll(seed, n)` gives turn n's dice from
the code, so the host's turn 7 and each player's turn 7 are the same dice.
PR-01: the host (and Host + Play) keeps a secret salt and shows a three-letter check word each roll
(`PipRowsTable.word(salt, n)`); the dice are `keyRoll(seed, n, word)`, so a Player phone cannot show a roll
before the host does. A word not on the list is refused. Saves from before keep the old dice.

| Phone | What it does |
|---|---|
| Host only | Shows the code, the table's names by seat, whose roll (turn n is seat n mod size), the dice, rolls so far, lock chips. Roll / Next roll / Back one, Game over. Crosses and records nothing. |
| Host + Play | The host card on top, seat 1's sheet below; Roll gives the table's dice. |
| Player | Types the code, the table size and their seat. When the host rolls, types the host's check word (PR-01), then Show the roll. Step 1 always; step 2 and the miss only on their own roll. The turn ends by itself. |

- Locks: my own lock is set by itself (`Say it: Berry locked!`). A lock by someone else is said out loud and tapped on
  the row's chip (tap again to take it back). 2 locked rows end the game once the turn is done.
- End: my 4th miss ends it (`Say it: 4 misses, game over!`); someone else's: Game over (with Sure?). The host ends on
  2 lock chips (Not over yet takes it back) or Game over. Each phone shows its total: read them out.
- Undo goes back 8 steps, across turns. Saves: `og.piprows.v1` with `mode` host / hostplay / player and the game in `T`.
- Stats: Player and Host + Play record `result: 'end'`, level `table`, `extra.table`.

## Files

| File | Job |
|---|---|
| `piprows.js` | Rules, pure: codes, daily, dice of turn n (seed + n only), steps, locks, end, scores, save check |
| `piprows-bot.js` | Pip bots Easy / Fair / Sharp and `casual` (for sims): human-like (cross worth, miss fear, slips, noise) |
| `ui/core.js` | State `PipRowsUI.S`, save `og.piprows.v1`, settings `og.piprows.settings`, drawing (dice, sheet, players) |
| `ui/setup.js` | Setup: At a table (Host only, Host + Play, Player: code, size, seat), Solo vs computer (1-3 bots, skill) or Pass the phone (2-5 names), Daily, Enter a code, How to play |
| `ui/play.js` | The turn flow: bots act at once, people are asked; row tap snaps to the nearest lit box; Undo; cover |
| `ui/end.js` | End screen, row table, Stats.record (`piprows`, level = skill or `table`) |
| `piprows-table.js` | At a table, pure: the host game (roll, next, back, lock chips, end) and one sheet at a table (roll by code, steps, roller rule, reported locks, end, valid) |
| `ui/host.js` | Host only screen, and the table pieces (code card, whose roll, lock chips, rolls so far) |
| `ui/table.js` | Player and Host + Play screen: Show the roll, steps, lock chips, Game over, Undo, end, Stats.record |
| `piprows-fx.js` | Dice tumble, pencil X, +n, LOCKED stamp, shake; off with Effects or reduced motion |
| `ui/start.js` | Opens the saved game or the setup |
| `css/base.css`, `css/sheet.css`, `css/end.css`, `css/table.css` | Row colours (light + dark), setup; tray and sheet; notes, cover, end, effects |

## Bots

`node tools/piprows-sim.js 300 easy,casual --swap` (seeded; `--swap` turns the seats round). 1 v 1, 600 games:

| Seats | Win % | Score |
|---|---|---|
| Easy vs casual | 24 / 76 | 44 / 62 |
| Fair vs casual | 50 / 50 | 65 / 65 |
| Sharp vs casual | 70 / 30 | 79 / 64 |

Tests: `tests/logic-piprows.test.js`, `tests/e2e-piprows.js` (390 + 320, light + dark, solo, pass the phone, miss, lock,
daily, codes, peek, keys, reload, offline, 0 outside requests), `tests/logic-piprows-table.test.js`,
`tests/e2e-piprows-table.js` (Host only, Host + Play, Player at 390 + 320, light + dark).
