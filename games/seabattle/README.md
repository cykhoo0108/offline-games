# Sea Battle

Hide your ships, pass the phone, take turns firing.

Folder `games/seabattle/`, menu group **Two players**. Back to the [main README](../../README.md).

Played by two people on one phone, or by one person against the computer (v1.256.0). The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

Hidden ships for two players passing one phone. Classic 10 × 10 fleet
(5, 4, 3, 3, 2) or Small 8 × 8 (4, 3, 3, 2). Options: ships may touch, hit =
shoot again (both off by default). Each player places ships (tap or drag,
Rotate, Random, Clear, Ready). Between turns a full-screen cover hides both
boards: hold the button (or tap twice) to show yours. Tap a square on the
other sea, then tap again or press Fire. No undo (hidden information). The
game is saved after every change (`og.seabattle.v1`) and always reopens on a
cover. Stats: games, Player 1 wins, Player 2 wins, best accuracy per fleet.

New game opens a screen with two big cards, **Classic** and **Special weapons**
(Special for a first game, then the last choice), and the rules with one line
each: fleet, Ships may touch, **Turn rule** (one of Normal, Salvo, Hit = shoot
again, Pity; they never mix) and, for Special, **Weapon draw** (Same for both,
or Each player own).

Special weapons: each ship carries one of two weapons, drawn at random from
the game's seed and shown on the setup screen. Carrier: Air strike (3 in a
line) or Scout plane (a row or column: yes/no, is a ship square not hit yet
there). Battleship: Cross bomb (a + of 5) or Big gun (2 × 2). Cruiser: Twin
shot (two single shots) or X bomb (centre + 4 diagonals). Submarine: Radar
(2 uses, a 3 × 3 count) or Sonar (2 uses, a column count). Destroyer: Torpedo
(along a row, stops at the first ship square not hit yet) or Depth charge
(3 random new squares of a 3 × 3). Radar, Sonar and Scout only tell. A weapon
is lost when its ship sinks; the Small fleet has no Carrier.

Turn rules: Salvo = shots a turn equal to your ships afloat, fired together.
Hit = shoot again = a hit gives another go. Pity = when your ship is sunk, your
next turn has 2 shots (never more), with a banner in your colour. Save format
v3; v2 saves resume with their v1.11.0 weapons (Salvo + hit-again read as
Salvo), v1 saves as Classic. Stats add Special, Salvo, Hit = shoot again and
Pity games and uses of each weapon; best accuracy counts Classic-mode games only.

v1.15.0 adds **Defenses** (Special weapons, on by default: sea mines 0-3 and AA
turrets 0-2 per player, hidden on empty water after the ships; a mine stops the
first Underwater attack that reaches it, a turret the first Air attack on its 2
rows; a shot destroys either) and **attack types** (Air, Underwater, Gun, Scan).
New games draw from weapon pool v2, which adds Bomber, Torpedo bomber and the
rare Atomic bomb (Carrier), Dive bomb (Battleship) and Sub strike (Submarine).
Save format v4; v3 saves keep pool v1 with Defenses off.

v1.20.0: in a new game each Sub strike shot walks **at most 4 squares**, the start square
included (`cfg.subWalk = 4`, `SeaBattle.SUB_WALK`). A game saved before v1.20.0 has no
`subWalk`, so its shots still run to the edge until it ends. Hits on a first use on a fresh
10 × 10 sea: 1.18 (was 1.52).

v1.215.0 adds **5 × 5 Classic**, a third card on New game: a 5 × 5 sea, 3 ships (Cruiser 3,
Submarine 2, Destroyer 2), ships never touch, one shot a turn, no weapons or defenses (fleet
`tiny`; `SB.config` forces Classic, Normal and no touching for it). The card is saved as
`mode: 'tiny'` in `og.seabattle.settings`, so the 10 × 10 / 8 × 8 pick stays for the other cards.
Stats: level `tiny` keeps its own best accuracy; sum `tiny` counts its games.

v1.256.0 adds **vs computer**: New game opens with **Play against** (A friend, the default, or The
computer) and, for the computer, a level: **Easy** (random shots, follows up a hit 65% of the time,
often fires next to ships it sank), **Fair** (hunts after a hit and along a line, a loose checkerboard,
forgets now and then) or **Sharp** (hunts, counts where ships still fit, a checkerboard; picks loosely
among its best squares and has the odd random shot). The computer plays Classic shots only (Classic and
5 × 5 Classic, every turn rule; the Special card is greyed out), hides its fleet with `SB.random` when
you press Ready (every legal layout as likely), thinks 0.65-1.5 s before each shot and sees only its own
shots and the ships it sank (`seabattle-bot.js`, a test checks the pick never depends on hidden ships).
You are Player 1 and fire first; there is no cover between turns (Pause still covers, one tap goes on).
`cfg.cpu` = `'easy' | 'fair' | 'sharp'` (left out for two players), save format still v4;
settings `opp: 'two' | 'cpu'` and `cpu`. Stats: `cpuEasy` / `cpuEasyWin` (and Fair, Sharp) per level;
vs-computer games add no Player 1 / Player 2 wins, and only your wins set best accuracy and average shots.

`node tools/seabattle-sim.js [games] [fleet] [rule] [touch]`: each level's average shots to sink a fleet
alone, and how often a casual person (bot style `human`, 53.8 shots) wins, firing first. 1000 games:

| Level | 10 × 10 shots | Person wins 10 × 10 | 8 × 8 | 5 × 5 |
|---|---|---|---|---|
| Easy | 65.9 | 76% | 77% | 75% |
| Fair | 54.7 | 51% | 52% | 57% |
| Sharp | 47.2 | 32% | 33% | 45% |

## Files

```
games/seabattle/        index.html, seabattle.css, seabattle.js (rules), seabattle-bot.js (the computer player), seabattle-ui.js + seabattle-ui-setup, -battle, -turn, -cpu, -end.js (the screens in 6 parts, in load order; shared names window.SeaBattleUI)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-seabattle.test.js  # placement, 500 random seeds x 4 rule sets, shots, sunk, win, all 10 weapons' squares at edges, radar/sonar/scout, twin, depth charge from the seed, the draw, turn rules, Pity, salvo, save v1/v2/v3
# Cup Cover, Five Moves, Sea Battle: play to a win, illegal moves, undo, views, save + paused, pause, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-seabattle.js /tmp/seabattle-out /tmp/seabattle-shots
# Sea Battle Defenses + new attacks (placement, hidden after the cover, each trigger and message, stats, offline):
NODE_PATH=/path/to/node_modules node tests/e2e-seabattle-defenses.js /tmp/seabattle-def-out /tmp/seabattle-def-shots
node --test tests/logic-seabattle-bot.test.js  # vs computer: config, save, fair play (no peeking), legal whole games for each level x fleet x rule, level order, hunt, think delay
# Vs computer (chooser, no cover, think, its shot on your fleet, pause, reload in its turn, win + loss + Stats per level, 2 players unchanged, 320 px light/dark, offline):
NODE_PATH=/path/to/node_modules node tests/e2e-seabattle-cpu.js /tmp/seabattle-cpu-out /tmp/seabattle-cpu-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
