# Map Rivals

A small turn-based strategy game: grow cities, explore a fogged map, take the other capital.

Folder `games/kingdoms/`, menu group **Two players**. Back to the [main README](../../README.md).

Played by two people on one phone, or alone against the computer (Easy or Normal). The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

A small turn-based strategy game for two players passing one phone (v1.16.0).
Our own rules, names and drawings. Each player starts with a capital and a
Spear on a seeded map; take the other capital (or all their cities) to win,
or have the higher score after the turn limit (20, 30 by default, 50, or none).

- **Map**: Small 11 × 11 (default) or Medium 14 × 14 squares of field, forest,
  mountain, shallow water and ocean, with berries, deer, fish and stone, 6-12
  neutral villages. Codes `Y11-<seed>` / `Y14-<seed>` (Y: the free code letter;
  `mulberry32(seed)`). The map is a canvas inside the play area: drag to pan,
  pinch, the wheel or + / − to zoom (down to the whole map), double tap to
  centre, a mini-map bottom left (tap to jump; it moves to the top while the
  selected square is under it). About 10 squares across at the default zoom
  (32 px at 320). The still map is painted into one layer and copied while
  panning.
- **Fair maps**: the capitals sit on point-symmetric spots (the same distance
  to the middle and the edges, 6+ apart), on a field with land all round, each
  with the same starter kit (2 berries, 1 deer). A map is kept only when there
  is a land path between the capitals, resources within 2 squares match per
  kind within 1, land within 3 squares within 4, the nearest village within 1,
  villages per side within 1, and each capital reaches 2+ villages on foot;
  otherwise the same random stream builds the next try (`unfair()` in
  `kingdoms.js`; tested for 200 seeds per size).
- **Fog**: you see 2 squares round your units and cities (3 from a mountain).
  Squares seen before stay as last seen (cities, resources), dimmed and hatched;
  units are only shown when in view.
- **vs Computer** (solo play): New game > Players: 2 players, vs Computer: Easy or
  vs Computer: Normal (kept in `og.kingdoms.settings` as `cpu`). You are Player 1 and go
  first; the computer is Player 2. No pass cover between turns: after End turn the
  computer plays on your screen, one action at a time (420 ms each for what you can
  see; moves in the fog, techs and rewards at once), the band says "The computer is
  playing", and input is locked until it hands back. Pause, Exit and a hidden page
  still bring up the cover; it plays on after it. The save keeps `cpu: 'easy' | 'normal'`;
  a save without it is a 2-player game as before. Stats: result `win` / `loss` / `end`
  for you, extras `cpuEasy`, `cpuEasyWin`, `cpuNormal`, `cpuNormalWin`, `turns`,
  `capital` (your capital wins); not in the Player 1 / 2 wins.
- **The computer** (`kingdoms-ai.js`, pure, seeded): `KingdomsAI.next(st, level, rnd, ctx)`
  returns one legal action, `apply` plays it with the rules. It reads only what its
  player sees: enemy units in view, cities from its memory, terrain on squares it has
  seen; it may guess the enemy capital from the public rule that capitals are
  point-symmetric. Each step in order: a level-up reward, Capture, the best attack,
  moves towards villages / enemy cities / unexplored land / its threatened cities, then
  gather, research, train, End turn (at most 80 steps a turn). Easy makes more random
  moves (10% of steps), forgets more units (12%), attacks only when clearly good and
  keeps fewer units; Normal rarely slips (3% / 5%), guesses the capital, pushes from
  turn 12. Tuned against a human-like bot (`tools/kingdoms-human-bot.js`: 15% random
  actions, 15% forgotten units, no capital guess), Small map, 30 turns, 2 x 200 games
  (`node tools/kingdoms-ai-sim.js 200 --level easy`, `--seed 5000`):

  | Level | Games | Bot wins | Losses | Draws | Avg turns |
  |---|---|---|---|---|---|
  | Easy | 400 | 70.0% | 30.0% | 0% | 28.9 |
  | Normal | 400 | 42.0% | 57.5% | 0.5% | 28.7 |

- **Pass and play**: End turn puts up the cover ("Pass the phone to Player 2",
  hold or tap twice). The map, panels and canvas are removed from the page
  under it. It also comes up on Pause (P), Exit and when the page is hidden;
  a reload opens on it.
- **Units** (cost / health / attack / defence / move / range): Spear 2/10/2/2/1/1,
  Bow 3/10/2/1/1/2 (Archery), Horse 3/10/2/1/2/1 (Riding), Shield 3/15/1/3/1/1
  (Shieldcraft). On water any unit is a **Raft** (attack 1, defence 1, move 2,
  range 2) and keeps its health. One move and one attack a turn: move then
  attack, or attack only; an attack ends the unit's turn. Forest, mountains and
  going on or off the water stop a move, and so does stepping next to an enemy.
  New units wait a turn; a unit that does nothing heals 2 (4 in its own city).
- **Combat** (deterministic, previewed before you attack): strength =
  stat × (1 + health ÷ full) ÷ 2; defence × 1.5 in a forest, on a mountain or in
  its own city, × 2.5 behind a wall. Hit = round(8 × A ÷ (A + D)), at least 1.
  If the defender lives and the attacker is in its range: back =
  round(4 × D′ ÷ (A + D′)) with its new health. The attacker stays where it is.
- **Techs** (9 in 3 branches; cost = tier × (cities + 2) + 2 coins):
  Woods: Trapping (deer) → Archery, Riding. Hills: Climbing (mountains) →
  Mining (stone), Shieldcraft. Water: Fishing (fish) → Sailing (shallow water as
  Rafts) → Navigation (ocean).
- **Cities**: coins at the start of your turn = each city's level + 1 (+1 for
  the capital, +1 per coin reward). Gather on your own land (the 8 squares round
  a city): berries 2 coins (no tech), deer 2, fish 2, stone 5 (+2 population).
  A city grows a level at level + 1 population and its player picks one reward:
  +1 coin a turn, a free Spear, or a city wall (once). A city keeps level + 1
  units; train on an empty city square.
- **Capture**: a land unit that starts its turn on a village or an enemy city
  presses Capture (its whole turn). A village becomes a level 1 city.
- **Score**: 20 a city, 5 a population, 10 a tech, 3 a unit (shown in the header).
- **Undo**: only your last move, and only when it showed nothing new.
- **Save**: `og.kingdoms.v1` after every change; settings `og.kingdoms.settings`.
  Stats `kingdoms`: games, Player 1 / 2 wins, draws, turns (average on the end
  screen), wins by capital, biggest empire (cities) per size.

## Files

```
games/kingdoms/         index.html, kingdoms.css, kingdoms.js (rules, map generator), art.js (Rough.js sketches), kingdoms-ai.js (the computer player), kingdoms-ui.js, kingdoms-ui-play.js, kingdoms-ui-end.js (canvas map, panels, cover, the computer's turn)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-kingdoms-ai.test.js   # the computer: legal moves, games end (20 seeds a size), no fog cheating, save with cpu
node tools/kingdoms-ai-sim.js 200 --level easy   # human-like bot vs the computer (dev only)
node --test tests/logic-kingdoms.test.js   # Map Rivals: map generator same + fair for 200 seeds per size, codes, movement + tech gates, combat + strike back, capture, techs, growth + rewards, turns + score, fog, save/load
# Map Rivals: new game + code, pan/zoom/mini-map, move + undo, research, gather + reward, train, capture, attack preview, cover, Exit, a game to a capital win, stats, 14 x 14 frame time, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-kingdoms.js /tmp/kingdoms-out /tmp/kingdoms-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
