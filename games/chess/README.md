# Chess

Play a friend on one phone, or the computer (Easy, Medium, Hard), or solve mate puzzles. Full rules, a Shuffled start, undo, move list.

Folder `games/chess/`, menu group **Two players**. Back to the [main README](../../README.md).

Our own code and our own piece drawings (inline SVG symbols in `index.html` and `puzzles.html`). No outside requests.
Some puzzle positions come from the Lichess puzzle database (CC0, see `credits.html`).

## How to play and rules

Tap a piece, then a marked square: a dot is a free square, a ring is a capture. The last move is tinted
on both squares; a king in check gets a red ring and the turn line says **Check**. Coordinates sit on the
left column and the bottom row.

Rules (`chess.js`, no DOM): every normal move, **castling** (tap the king, then its end square or the
rook), **en passant**, **promotion** with a choice of queen, rook, bishop or knight (a small box over the
board; Cancel takes the pawn back). The game ends on **checkmate**, or is a draw on **stalemate**, the
**same position 3 times** (pieces, side to move, castling rights and an en passant capture that is really
there), **50 moves** each with no pawn move or capture (drawn at once, no claim), **too few pieces**
(K v K, K + one knight or bishop v K, or only bishops all on one colour), or an accepted **draw offer**.
**Resign** asks first.

**Shuffled start** (in the New game box): the back row is one of the 960 Chess960 rows (numbered 0-959
the usual way, `Chess.shuffled(n)`; 518, the normal start, is never picked), the same for both sides.
Castling follows the Chess960 rule: the king ends on g / c and the rook on f / d, every square either
crosses or lands on must be empty but for those two, and the king may not be in check on any square it
crosses. The number shows under the board and is saved.

**Gated (v1.233.0, Linked games Phase 7):** Shuffled start opens after 5 wins vs the computer (any level; Stats sums, so old
wins count), or by a claim or Pennies in the Passport Collection (`chess.mode.shuffled`, `js/mode-gate.js`). Locked, its
button shows a lock and the New game box says the task and n of 5; a saved shuffle pick falls back to Normal. A shuffled
game already saved plays on.

**Two players:** Undo takes back one move each tap. Offer draw asks the other player. View: fixed (White at
the bottom), **Rotate each turn**, or **Face-to-face** (on by default, `js/facetoface.js`): Black's pieces,
tray and turn line are drawn upside down, and toasts, the end box and the Checkmate banner show twice.

**Against the computer** (`Chess.think`): alpha-beta (negamax, PVS, null move, a 128k-entry table,
killers and history, quiescence on captures) with simple piece-square tables and a bishop-pair bonus.
It runs in a Web Worker (`chess-worker.js`); with no worker it runs on the page. Easy searches 1 move
with large random noise (±260), Medium 3 moves with small noise (±35, 350 ms cap), Hard deepens until
700 ms (depth 7-8 on a laptop). Mates are never thrown away by the noise. The reply waits at least
350 ms. Pick White or Black; as Black the board is turned and the computer opens. Undo takes back your
last move and its reply. Pausing stops the thinking. Offer draw: it says yes only when it stands at least
0.6 pawns worse.

**Puzzles (v1.248.0, `puzzles.html`):** pick **Puzzles** in the New game box (Open puzzles). Design, mocks and shots:
`offline-apps-design/new-ideas/chess-puzzles/`. Three screens: the list (today's puzzle with a streak, one row a
group, a "Play a game of Chess" row), the tiles of one group, and play. Groups: Mate in 1 (48), Mate in 2 (60),
Mate in 3 (48), Mate in 4-5 (30), Stop the mate (44: they threaten mate, find the one safe move). You play the side
to move; for Black the board is turned. A good move gets their stored reply; a wrong one is played, the board shakes,
the computer answers it (the worker, Medium, 300 ms), then both slide back. Hint 1 lights the piece, hint 2 marks its
square. Stars: 3, -1 for a wrong move (once) and for each hint, at least 1; Show answer (after 3 wrong moves) gives 0.
Any mate on the last move counts. Mate in 1 names its kind of mate on the solved card. The daily is the same on every
phone (day number since 2027-01-01, tier by weekday, never a Mate in 1). Back: play -> tiles -> list -> the Chess
New game box (`./?new`). Save `og.chess.puzzles` = `{ v, best: { id: stars }, streak, bestStreak, last }`; Stats
`chess-puzzle` (a solved puzzle stamps Chess); Weekly Tour task t6.

Puzzle files: `chess-puzzle.js` (rules, no DOM), `data/puzzles.js` (data), `chess-puzzle-board.js` (board drawing),
`chess-puzzle-ui.js` (list, tiles), `chess-puzzle-play.js` (play), `chess-puzzle.css`, `chess-puzzle-play.css`.
`chess-mate.js` is the solver (exhaustive mate search, stalemate never a win, and `pattern`: the kind of a mate) for
the build tool and the tests. Build (node, not shipped): `tools/chess-mine.js` (our computer plays itself and keeps
mate positions), then `tools/chess-puzzles.js --gen <jsonl> --li <lichess csv slice>` proves, picks (at most 4 Mate in
1 of one kind, laid out so no kind repeats) and writes `data/puzzles.js`.

**Save:** `og.chess.v1` = `{ v, mode: 'two'|'cpu', level, you, n, moves: ['e2e4', 'e7e8q', 'O-O', ...],
result, paused, rec }`, written after every move and replayed on open (a bad token: start fresh). A game in
progress opens paused. `og.chess.settings` keeps the view and the last New game choices. Stats `chess`:
games played, White wins, Black wins, draws, and wins against the computer per level.

## Files

```
games/chess/   index.html (page + piece symbols), chess.css, chess.js (rules + computer), chess-ui.js (board, save), chess-worker.js
               puzzles.html, chess-mate.js, chess-puzzle.js, data/puzzles.js, chess-puzzle-board.js, chess-puzzle-ui.js,
               chess-puzzle-play.js, chess-puzzle.css, chess-puzzle-play.css (Puzzles)
```

## Tests

```sh
node --test tests/logic-chess.test.js   # perft (start + 5 known positions, one Chess960), castling, en passant, promotion, names, end rules, all 960 starts, the computer (legal, in time, mate in 1), save / load, menu row
node --test tests/logic-chess-puzzles.test.js   # proves all 230 puzzles again (about 10 s), the Mate in 1 mix, the puzzle rules, daily, save
NODE_PATH=/path/to/node_modules node tests/e2e-chess-puzzles.js <outDir>   # setup, list, tiles, wrong, hint, solve, promotion, Black, Stop the mate, daily, Back, 390/320 light/dark, offline
NODE_PATH=/path/to/node_modules E2E_PORTS=8625-8649 node tests/e2e-chess.js <outDir>   # 61 checks: menu card, play, castle, promote, mate, views, pause, computer, Shuffled start, 390/320, dark, offline, 0 outside requests
```
