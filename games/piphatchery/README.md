# Pip Hatchery

Our own dice-draft, roll-and-write beast park game. Draft 2 dice a round, gain what they show, give each die a job,
hatch round made-up beasts, build pens, huts and Big Builds on a 10 x 10 map, lay paths and walk a tour each park day.
Three seasons of 2 rounds. Rules text, beasts, Keepers, map and art are our own. Light only (an art-led game).

Design, mocks and shots: `offline-apps-design/new-ideas/dino/` (DESIGN.md, RULEBOOK-CHECK.md, PHOTO-CHECK.md,
`static/`, `anim/`, build shots in `build/`).

## Rules

| Part | Rule |
|---|---|
| Dice | 6 dice, each its own colour, mark and lean: Sprout (Leaf), Snap (Fang), Sun (Coin), Pebble (Path), Guard (Shield), Wish (Star). Faces in `data/dice.js`: 24 of 36 carry 1-3 danger. |
| Pool | 2 dice a player + 1 (2 players: 5 of the 6; 3: all 6 + 1 copy; 4: all 6 + 3 copies). Snake draft; the start seat turns round each round and picks first and last. |
| Gain | My 2 dice: their goods, no danger. The left-over die: everyone gains its goods and its danger. A slash face is A or B; Wish's "any" is any 1 good. |
| Jobs | Each die I took does one job: Hatch (up to 4 beasts), Forage (2 Leaf or 1 Fang), Stash (2 Coins or 2 Shields), Craft (3 Paths, or a Snack Hut, Whirly or Trinket Stall), Echo (the die's goods once more, no attractions). The same job twice: +1 danger. |
| Beasts | 6 kinds (`data/beasts.js`), 2 a size: Munchers (Leaf), Nippers, Stompers (Fang + Star). A Star stands in for a missing Leaf or Fang. The first of a kind places its pen (2x2, 3x2, 3x3); 4 of a kind at most. |
| Map | Buildings (Gate included) never touch, not even at a corner. A path goes next to the Gate, a path or a building, and no path square joins more than 2. Map A Sunny Meadow (3 rocks), map B Fern Stream (paths cross on 2 bridges). |
| Crew | 3 Home Keepers on every sheet (3 coins, 2 points), 3 dealt Keepers (3-4 coins, 3 points) and 3 dealt Big Builds (5-8 coins), paid a coin at a time. Swap 2 coins for 1 Fang, Path or Shield any time. Coins and spare paths: 5 kept at the end of a round. |
| Park day | Huts pay coins, Whirlies cheer, stalls roll a die; Keepers act. Then a tour from the Gate (traced by taps, or Best tour): +1 Cheer per new building, an open exit it ends at is circled. Then every Cheer mark reached pays, and the danger check: danger over shields lets beasts out (Escapes, -1 each); Escapes 4, 8 and 12 bring a Mishap (each kind once). |
| Score | Beasts, Keepers, Big Builds (placed), circled exits the Gate still reaches, the Cheer row, 1 per 2 spare sparks, solo goals (+4 each), minus Escapes. Ranks: Sprout Keeper, Park Ranger 40, Head Keeper 60, Hatch Legend 80. |

## Modes

The code (`HATCH-1234`) seeds the deal, the pool of each round, Pip's card and stall rolls. Choices never change later rolls,
so every phone with the same code has the same dice.

| Phone | What it does |
|---|---|
| Solo | Pip takes 2 dice by place and sits on 2 jobs (using one costs Pip's die's danger). Take 2 of the 4 left; of the last 2, one gives its goods, the other its danger. Pick 3 of 5 goals. Beat the target. The first solo game is a starter park (easy Keepers, no Big Builds). |
| Pass the phone | 2-4 keepers, snake draft on one phone, a Hand the phone screen between people. |
| Host only | The draft board: code, whose pick (big), the pool, picks so far, the left-over die, Back one, Next round. Records nothing. |
| Host + Play | The board on the Dice panel; Play my sheet takes seat 1's dice. The board moves on with the sheet. |
| Player | Types the code, table size and seat; taps the 2 dice they took and the left-over die. |
| Today's park | `#daily`: a solo game with the day's code (map A on even days, B on odd). |

Seat catch-up is sim-tuned: at 4 players seats 3 and 4 start with 1 extra Fang; at 2 and 3 players nobody does.

## Files

| File | Job |
|---|---|
| `data/dice.js`, `beasts.js`, `keepers.js`, `maps.js`, `targets.js` | Tables only: dice, beasts and jobs, Keepers and Big Builds, maps, Cheer marks, Mishaps, goals, ranks, solo targets |
| `logic/core.js` | Codes, daily, the deal, pools, snake order, Pip's card, faces, shapes, the grid, fits, path rule |
| `logic/sheet.js` | One sheet: goods, a round's dice, gain, jobs, hatch, place, paths, pay, Swap, round end |
| `logic/tour.js` | The park graph, tour checks, best tour, apply, exits the Gate reaches |
| `logic/park.js` | Park day income and powers, Cheer marks, the danger check, Mishaps |
| `logic/score.js` | Score parts, goals, ranks |
| `logic/game.js` | A game: solo / pass / player / hostplay, draft, turns, park days, results, save check |
| `logic/table.js` | The host's draft board |
| `logic/learn.js` | Learn to play (`HatchLearn`): the fixed round (HATCH-2434, starter), its 8 steps and what each tap waits for |
| `piphatchery.js` | Node entry (loads the logic parts in page order) |
| `ui/art.js` | Icons, dice, beasts, keepers, map bits, decorations (from the static mock) |
| `ui/core.js` | State `HatchUI`, saves (`og.piphatchery.v1`, `.settings.v1`, `.best.v1`), undo, the strip, panels, tabs, dots |
| `ui/dice.js`, `park.js`, `lab.js`, `crew.js`, `score.js` | One panel each |
| `ui/day.js` | Park day steps |
| `ui/setup.js`, `host.js`, `main.js` | Home, setup, goals, hand; the host board; wiring and keys |
| `ui/learn.js`, `css/learn.css` | Learn to play: the first-open offer (`og.piphatchery.learn.v1`), the step bubble and ring; replay from How to play and the menu. Never saved, never counted |
| `ui/fx.js` | Dice tumble, pops, hatch wobble, ink-in, tour trace, danger shake, confetti; off with Effects or reduced motion |
| `css/base.css`, `panels.css`, `park.css`, `end.css` | Page, panels, map, final |

## Balance

`tools/piphatch-bot.js`: a casual bot (looks at 6 spots, slips 20%, thinks only about now) and a careful one.
`node tools/piphatch-sim.js 300 --seats [--write]` (seeded):

| Set | Casual mean | Casual p25 (target) | Careful mean | Casual wins | Careful wins |
|---|---|---|---|---|---|
| Map A | 61 | 54 | 62 | 77% | 78% |
| Map B | 59 | 53 | 62 | 75% | 79% |
| Starter (target = casual p10) | 61 | 50 | 63 | 93% | 94% |

Pass the phone, casual bots, seat win %: 2 players 52 / 48; 3 players 33 / 35 / 32; 4 players 24 / 24 / 26 / 27.
Known: the bots rarely reach exits and seldom finish Big Builds (a 10 x 10 park fills fast); a planning player scores more there.

Tests: `tests/logic-piphatchery.test.js`, `tests/e2e-piphatchery.js` (390 + 320, a whole solo game by taps, hatch with a
pen, tour by taps, pass the phone, Host only + Player same dice, Host + Play, daily, reduced motion, reload, offline,
0 outside requests).
