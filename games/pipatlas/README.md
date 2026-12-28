# Pip Atlas

A flip-and-draw map game. Each turn one shape card flips; every mapper draws it on their own 11 x 11 map, turned or
flipped, in one of the card's lands. Four seasons, four goal cards, coins and moles. The rules idea follows
Cartographers (Thunderworks Games); the name, the maps, every card, goal and mole card, and all the art are our own.
Light only (an art-led game), in the Pip Rails paper-and-ink look.

Design, mocks and shots: `offline-apps-design/new-ideas/atlas/` (NOTES.md, static/, anim/, shots/, build/).

## Rules

| Part | Rule |
|---|---|
| Map | 11 x 11. Map A Green Vale: 5 hills, 6 old stones. Map B Misty Isles: 5 isle lakes (water that is there from the start), 6 old stones. Hills and isle lakes are the map's **landmarks**. |
| Cards | 12 shape cards (`data/cards.js`), each with a time (0, 1 or 2) and 1 to 4 lands. Shuffled each season. |
| Seasons | Spring 8 time, Summer 8, Autumn 7, Winter 6. Cards flip until the season's time is used up. |
| Draw | Pick the land, tap the map: the ghost goes there (its middle square under the finger), a drag slides it; Turn, Flip, Back, **Draw it here**. Every square must be empty. A shape that fits nowhere: 1 square of any land. |
| Goals | 12 goal cards in 4 groups (A woods, B water / farm, C homes, D the map); the game code deals one of each. Spring scores A + B, Summer B + C, Autumn C + D, Winter D + A. |
| Coins | 1 star each, every season. Covering an old stone: 1. A coin card (Hamlet, Small Field, Brook): 1. A landmark with all 4 sides filled (the edge counts): 1. |
| Moles | 4 mole cards; one joins the deck each season (one not flipped stays). The app digs it into every map the same way: from the card's corner, walking down or across, the first spot it fits (turned or flipped if needed; no room: 1 mole on the first empty square). Each empty square next to a mole: -1 star a season. |
| Ranks | Sketcher, Trail Finder 40, Map Maker 70, Grand Atlas 100. |

## Modes

- **Solo**: beat the target score for the goal set (`data/targets.js`). A win is Stats `won`.
- **Pass the phone**: 2 to 4 mappers, one map each; a Hand the phone screen before each mapper's turn; season tabs and a final board.
- **Host**: flips the cards for the table and shows the code, map and goals (Back one undoes a flip). Draws nothing, records nothing.
- **Player**: types the host's 4 digits and picks the same map; the same code deals the same goals and cards, so the phone steps through the host's cards by itself.
- **Today's map** (`#daily`, `?daily`): a solo game with the day's code (map A on even days, B on odd). Stats `daily` on a win.

The game code (`ATL-1234`) seeds everything: goals and every season's cards (`A.deal`). Players' draws never change the
deal, so every phone with the code stays in step. Undo takes back the last draw (or the last mole OK) until the next
season starts; on the season screen it is "Not over yet".

## Files

| File | Job |
|---|---|
| `data/cards.js` | Lands, seasons, shape cards, mole cards, goal cards, ranks, the 2 maps (tables only). |
| `data/targets.js` | Solo targets, one per map and goal set (162), written by `tools/pipatlas-sim.js`. |
| `logic/core.js` | Codes, the deal, shapes (turn, flip, fit, spots), where moles dig. Pure. |
| `logic/score.js` | The 12 goal scorers, coins, mole cost, a season's tally, ranks. Pure. |
| `logic/game.js` | One game: modes, phases (card, hand, mole, season, over), draw, undo, load. Pure. |
| `ui/art.js` | The map, shapes, land chips and icons as SVG. |
| `ui/core.js` | Shared UI state, saves (`og.pipatlas.v1`, `.settings.v1`, `.best.v1`), screens, small pieces. |
| `ui/setup.js` | New game: mode, mappers, map, code; the dealt goals. |
| `ui/play.js` | The card, land buttons, the ghost (tap, drag, keys), Draw, Undo. |
| `ui/screens.js` | Pass the phone, moles, season end (tap a row to light it), final, Stats.record. |
| `ui/host.js` | The host phone. |
| `ui/fx.js` | Ink-in, coin flight, mole dig, banner, count-up. Off with Effects or reduced motion. |
| `ui/main.js` | Home, menu, wiring. |
| `css/*.css` | base, setup, play, end. |

## Balance (v1.23x.0 build)

`tools/pipatlas-bot.js` has a casual bot (looks at 8 random spots a card, takes a random one of them 20% of the time,
thinks half a season ahead) and a careful one (every spot, no slips). `node tools/pipatlas-sim.js 200 --jobs 2`:

| Bot | Mean | p10 | p50 | p90 |
|---|---|---|---|---|
| Casual | 66 | 48 | 66 | 84 |
| Careful | 109 | 91 | 108 | 127 |

- Targets: the casual bot's 25th percentile on each set, so a casual player beats it about 3 games in 4 (76%).
  Targets run 45 to 70 (max / min 1.56: no goal set is 2x harder); map A mean 57.9, B 57.8.
- Goal cards (casual, end of game): every one scores 5 to 13 stars.
