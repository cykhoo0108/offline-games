# Five Moves

A 5 × 5 board where five move cards say how pieces may move.

Folder `games/fivemoves/`, menu group **Two players**. Back to the [main README](../../README.md).

Played by two people on one phone, or alone against the computer (v1.294.0, gamer review FM-2).

## vs Computer

More > **vs Computer: Easy** or **Normal** (or **2 players**). You are Player 1 (bottom, circles); the deal still says
who starts. The computer moves 0.75 s after you, passes when no piece can move, and takes a draw offer only when it is
behind. Rotate and Face-to-face are off while it plays. Undo takes back your move and its reply. The mode is saved in
`og.fivemoves.settings.cpu` and in the game save (`cpu`; a save with none is a 2-player game). Stats: vs-computer games
add `cpuEasy` / `cpuEasyWin` / `cpuNormal` / `cpuNormalWin`, not Player 1 / 2 wins.

`games/fivemoves/fivemoves-ai.js` (pure): negamax with alpha-beta (Easy 2 plies, Normal 3) on `move` / `undo`, a
score of pawns, pieces forward, the leader's road home and squares under attack, and per-level mistakes (forget the
reply, a loose move, score noise). A winning move is always taken. `node tools/fivemoves-ai-sim.js 200 [--seed 9]`:
the casual test bot ('human' level) against each level, a random deal each game. v1.294.0, 200 games, two seeds:
vs Easy the bot wins 70.0 / 71.5 %, vs Normal 41.5 / 41.0 %. The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

A 5 × 5 board. Each player has a leader and four pawns, and holds two of
five move cards from our own deck of 16. Play a card to move a piece the way
the card shows, then swap that card for the spare. Win by taking the other
leader or by moving your leader onto their home square. With no legal move you
pass and still swap a card. Deal codes `U-nnnnn` (Enter # or a link), undo,
offer draw, resign, Rotate each turn or Face-to-face (`og.fivemoves.v1`,
`og.fivemoves.settings`). **Face-to-face** (on by default since v1.22.0 when
nothing is saved; a saved choice is kept): Player 2's cards, the top turn band
and a copy of the hint line face Player 2; a copy of the band sits under Player
1's cards. The spare card sits with, and faces, the player who takes it next
(the player to move). Hint toasts, the end box's title and text and the win
banner show twice, one copy upside down (`js/facetoface.js`, `css/facetoface.css`). Stats: games, Player 1 wins, Player 2 wins, draws,
longest game.

## Files

```
games/fivemoves/        index.html, fivemoves.css, fivemoves.js (logic), fivemoves-ai.js (computer player), fivemoves-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-fivemoves.test.js  # every card for both players, captures, both wins, swap, pass, pinned deals, 300 random games
node --test tests/logic-fivemoves-ai.test.js  # computer: legal moves and passes, games end, wins taken, speed
# Cup Cover, Five Moves, Sea Battle: play to a win, illegal moves, undo, views, save + paused, pause, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-fivemoves.js /tmp/fivemoves-out /tmp/fivemoves-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
# Face-to-face in all three games: ON by default, P2 side turned, messages twice, OFF = v1.21.0 look, remembered:
NODE_PATH=/path/to/node_modules node tests/e2e-facetoface.js /tmp/ftf-shots [checkout of the release before]
```
