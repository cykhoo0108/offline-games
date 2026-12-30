# Cup Cover

Tic-tac-toe with cups; a bigger cup covers a smaller one; 3 × 3 or 4 × 4.

Folder `games/stacktac/`, menu group **Two players**. Back to the [main README](../../README.md).

Played by two people on one phone, or alone against the computer (v1.294.0, gamer review ST-1).

## vs Computer

More > **vs Computer: Easy** or **Normal** (or **2 players**). You are Player 1 (bottom) and move first; the computer
moves 0.65 s after you. Rotate and Face-to-face are off while it plays. Undo takes back your move and its reply.
The mode is saved in `og.stacktac.settings.cpu` and in the game save (`cpu`; a save with none is a 2-player game).
Stats: vs-computer games add `cpuEasy` / `cpuEasyWin` / `cpuNormal` / `cpuNormalWin`, not Player 1 / 2 wins.

`games/stacktac/stacktac-ai.js` (pure): negamax with alpha-beta (Easy 2 plies, Normal 3, 2 on 4 x 4), a score of open
lines and big cups in hand, and per-level mistakes (forget the reply, a loose move, score noise). A win in one is
always taken. `node tools/stacktac-ai-sim.js 200 [--n 4]`: the casual test bot ('human' level, moves first) against
each level. v1.294.0, 200 games (100 on 4 x 4):

| Board | vs Easy (human wins) | vs Normal |
|---|---|---|
| 3 x 3 | 69.5 % | 40.0 % |
| 4 x 4 | 70.0 % | 33.0 % | The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

Tic-tac-toe with cups. Each player has two small, two medium and two large
cups. On your turn, put a cup from your tray on an empty square or on a
smaller cup (yours or theirs), or move one of your top cups. Covered cups show
again when the top cup leaves. Three in a row wins. If lifting a cup shows the
other player's row, they win, unless the same cup lands on that row. The same
position three times is a draw. **4 × 4** variant: three of each size, four in
a row. Rotate each turn or Face-to-face view, undo, resign
(`og.stacktac.v1`, `og.stacktac.settings`). **Face-to-face** (on by default since
v1.22.0 when nothing is saved; a saved choice is kept): the turn band and Player
2's tray face Player 2, an upright copy of the band sits under Player 1's tray;
hint toasts, the end box's title and text and the win banner show twice, one
copy upside down (`js/facetoface.js`, `css/facetoface.css`). Buttons and menus
face Player 1. Stats: games, Player 1 wins,
Player 2 wins, draws, longest game.

## Files

```
games/stacktac/         index.html, stacktac.css, stacktac.js (rules), stacktac-ai.js (computer player), stacktac-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-stacktac.test.js   # cover rules, reveal rule, repetition draw, 4 x 4, undo, replay
node --test tests/logic-stacktac-ai.test.js   # computer: legal moves, games end, wins taken, rows blocked, 4 x 4 speed
# Cup Cover, Five Moves, Sea Battle: play to a win, illegal moves, undo, views, save + paused, pause, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-stacktac.js /tmp/stacktac-out /tmp/stacktac-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
# Face-to-face in all three games: ON by default, P2 side turned, messages twice, OFF = v1.21.0 look, remembered:
NODE_PATH=/path/to/node_modules node tests/e2e-facetoface.js /tmp/ftf-shots [checkout of the release before]
```
