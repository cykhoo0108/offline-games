# Gomoku

Five in a row on a 15 x 15 board. Play a friend on one phone or the computer (Easy, Medium, Hard).

Folder `games/gomoku/`, menu group **Two players**. Back to the [main README](../../README.md).

Laid out like [Chinese Chess](../xiangqi/README.md) (user: "same as current Chinese Chess design"): the New game box,
the turn line, Undo / Offer draw / Resign / New, Pause, the **!** Threat marks sheet, Face-to-face, How to play.
Name: "Gomoku" is the plain name of the game, used by many apps, so it is shown as is.
Design and mocks: `offline-apps-design/gomoku/` (DESIGN.md, mock.html, anim.html, shots/).
The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

Black moves first; players take turns putting one stone on an empty point; stones never move. **Free** (default):
five or more in a row (row, column or either slant) wins, so six in a row wins too. A full board is a draw, as is an
accepted draw offer. No opening rule (Swap, Swap2).

**Renju** (v1.258.0, the **Rules** row in New game; kept in `og.gomoku.settings` as `rule` and in the save): a fairer
game, as Black's first move is an edge. Black only may not play a point that makes a **double three** (two open
threes at once), a **double four**, or **six or more** in a row. Exactly five always wins first, and a four plus a
three is allowed. A three only counts when one more stone makes a straight four and that stone is itself allowed
(so "false threes" are left out, checked again inside, up to 6 deep). White has no limits; White's six wins. Such
points get a small grey cross on Black's turn (a person's turn only); a tap on one shows a one-line toast with the
reason and places nothing, and its label says "Black may not play here". Rules in `renju.js`
(`Renju.forbidden(board, i)`, `Renju.all(board)`), used by `G.move` (refuses), `G.banned` and `G.spots`.
The computer under Renju: as Black it never plays a forbidden point (and a last check swaps one for the best allowed
point); as White it does not block Black's forbidden points, and likes a four whose only block is forbidden for Black
(Medium, Hard; Easy half the time). Bot matches: Hard vs Hard Black wins 6/6 in Free and 0/6 in Renju.

**Placing:** a point is only about 20 px wide on a 320 px phone, so the first tap puts a see-through **ghost** stone
there with a cross-hair; tap the same point again to place it (tap another point to move the ghost, Esc drops it).
**One tap** (view row) places at once. Keys: arrows move the focus, Enter or Space picks, then places.
**Numbers** shows each stone's move number (the game's move history, the usual way Gomoku is written down); the
last stone has a small red ring, or a red number with Numbers on. Both kept in `og.gomoku.settings`.

**Threat marks** (the **!** button, like Chinese Chess): **Mine** (default) rings the points where the other side
makes five next move (thick ring + round **!**) and where it makes an open four (dashed ring: from an open three);
**Both** also puts a blue ring + square **+** where the side to move makes five. The turn line says "! 2 to block"
(five points) or "! open three". Against the computer: on your turn only. Shapes, not colour alone; each point's
label says it too.
**Hints** (v1.218.1, user ask): an On / Off switch (`role="switch"`, the word On or Off beside it) in the New game
box and at the top of the **!** sheet. Off: no threat marks for either side, in both modes, no "to block" in the
turn line and no threat words for screen readers; the Mine / Both buttons grey out. Default On; kept in
`og.gomoku.settings` as `hints`. An old saved `threat: 'off'` reads as Hints Off.

**Board size** (v1.218.1): the largest square that fits the width and the height left after the bar, status,
buttons and View row (`--keep` in `gomoku.css`; Face-to-face adds its top line). A phone keeps the 300 px floor, so
it is as before; an iPad fills the screen (796 px at 820 x 1180).

**Face-to-face** (two players, on by default as in Chinese Chess; `js/facetoface.js`): White's turn line is drawn
upside down above the board; toasts, the "Five in a row!" banner and the end box text show twice.

**Effects** (`gomoku-fx.js`, off with the Effects switch): a placed stone drops in (a bit big, settles once, its
shadow tightens, 280 ms); a win draws the line through the five (0.35 s), the five stones pulse one after another,
a few sparks and a "Five in a row!" banner. Reduced motion: the stone fades in, the line just shows.

Rules (`gomoku.js`, no DOM): `G.move`, `G.undo`, `G.replay` (stops at a taken or bad point), `G.fiveAt` (the
run of 5+ through a stone), `G.shapes` (what a stone on a point makes along each of the 4 lines: five, open four,
four, open three, three, open two, two; a 9-point line seen as a base-3 code, worked out once and kept in a
19683-entry table), `G.spots` (the threat-mark points).

**The computer** (`gomoku-ai.js`, no DOM and **no clock**: it counts work in nodes, so it plays the same on any
machine and its tests need no fake clock; `gomoku-worker.js` runs it in a Web Worker, on the page if a worker
cannot start). Each point is scored from its shapes for both sides (five, open four, double four, four + open
three, double open three, then a sum). **Easy**: takes a five 90% of the time, blocks a four 60% and an open three
35% (a miss means it did not see it), then picks from its top 6 points with wide noise. **Medium**: always takes a
five and blocks a four, blocks an open three 80%, top 3. **Hard**: five, block a four, its own open four, a
four-chain win search (VCF, 3000 nodes), block an open three with the point that leaves no open four (or a four of
its own), stop your four-chain win, then a 3-ply alpha-beta over the best 8 points. It opens in the centre. Bot
matches (20 games each, `tools`-style sim, not shipped): Hard beats Medium about 80-90%, Medium beats Easy 100%.
Against the computer you pick Black (first) or White; the board never turns. **Undo** takes back your last move
and its reply. It accepts a draw only when it stands clearly worse or the board is nearly full.

**Save** `og.gomoku.v1`: `{ mode, level, you, moves: [point, ...], result, paused, rec }`, replayed on open; a game
in progress opens paused. **Stats** `gomoku`: games played, Black wins, White wins, draws, longest game (moves),
wins against the computer per level. A game left with **New** is not counted.

## Files

```
games/gomoku/   index.html (markup), gomoku.css, renju.js (Renju forbidden points, no DOM), gomoku.js (rules, no DOM), gomoku-ai.js (computer, no DOM),
                gomoku-fx.js (effects), gomoku-ui.js (board, setup, save), gomoku-worker.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-gomoku.test.js   # fives in rows, columns, both slants, edges, six; full board; undo; replay;
                                         # shapes; spots; the computer takes five, blocks fours and open threes; levels
node --test tests/logic-renju.test.js    # Renju: double three, split three, false threes, 4-3, double fours, overline, five first, the computer
NODE_PATH=/path/to/node_modules node tests/e2e-gomoku.js $KIROCREW_SCRATCH/gomoku-shots   # screens, 390 + 320, dark, offline
```
