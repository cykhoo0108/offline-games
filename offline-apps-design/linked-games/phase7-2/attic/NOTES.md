# Phase 7.2 part `attic`: Pip Swap World 8 "The Attic Trunk"

Collection item `pipswap.map.attic` (Attic Trunk, 60 Pennies). Own route: beat a World 7 boss (level 153 or 154 won in
`og.pipswap.v1` best), with Linked games on or off. Otherwise claimed or bought in the Passport Collection.

## What the player gets

- An 8th world card after The Dye Pot: **8 · The Attic Trunk**, "Trunks that open to their own colour."
  Locked: grey art, a lock and the line "Beat a World 7 boss to open it. 0 of 1." A tap shakes the card and toasts
  the line; nothing opens. When the Passport has it waiting, the line is "Ready: claim it in your Passport Collection."
- 20 levels (shown 141-160) and 2 bosses, the usual tiers: 1-10 easy (a tip first), 11-15 medium (shaped boards),
  16-20 hard (2 goals), Boss 1 and Boss 2 past the gate at 15.
- A new blocker, the **trunk**: a wooden chest with a brass latch showing a button of one kind (colour AND shape, so
  colour is never the only cue). One rule: *a trunk opens when you match its colour next to it; a blast opens it too.*
  Another colour next to it does nothing. Goal chip "Trunks n".
- Its own map: a stair of floorboards (the road goes down two steps a flight, three flights), a red rug runner on
  the road, a light beam from a round window, cobwebs, trunks and a hat box by the walls, dust motes drifting.
- A trunk opening: the lid flies up and fades, a gold gleam (Effects off / reduced motion: it just goes).

### Example turn

Level 141 "The trunk": two red trunks sit side by side in row 4. Row 5 under them has red, red, yellow, red. Swap the
yellow with the red to its right: three reds clear under the left trunk, it opens (Trunks 1 of 2) and a button falls
in. A blue line under the right trunk would do nothing to it; a Zip through row 4 would open both.

## Picks (my own answers)

| Question | Pick | Why |
|---|---|---|
| The blocker | Colour trunk ('0'-'5' in rows) | New thinking (aim a colour), one short rule, uses the button art children know |
| Blasts open it? | Yes, any colour | Keeps it fair for a casual player; specials stay the "power" answer |
| How built | 1 layer of lint + `S.trunk` colour | Falls, fills, lids, thread paths and moths already treat lint right; tiny engine change (2 hooks: `near`, `lint`) |
| Ids | 155-174, bosses 175, 176 | After every old id (no save moves); `js/link-collect.js` swapBoss(7) still reads 153/154 |
| World open rule | Gate (`W.gate`), not level 10 of World 7 | The brief's own route; ps-tiers `E.gateOpen`, page adds the Passport (`ui/attic.js`) |
| Boss 1 The Locked Trunk | A glass lid over the trunks and felt; make a Zip to lift it | Reuses the lid trick with the new blocker |
| Boss 2 Moths in the Attic | Two moths pace over 2-layer felt; trunks at the ends | Moths + trunks; moth paths avoid trunk squares (a moth waits on lint) |
| Moves | Casual bot near World 7's tier mean, human bot in the test band | The brief's band; tests/logic-pipswap.test.js keeps its own band |
| Light / dark | Light only | Pip Swap is light only |

## Save keys

No new key. `og.pipswap.v1` keeps World 8 stars by id (`best["155"]` ...), `open`, `map.at["7"]`, `map.gate["7"]`.
A game in play keeps `trunk` (64 numbers) in `cur`. The lock reads `og.link.v1` through `js/mode-gate.js` (never writes).

## Sim (tools/pipswap-attic-sim.js 100, the level's own moves; full table: sim-attic.md)

Casual bot = `PipSwap.CASUAL`; human = `PipSwap.HUMAN` (the bot `tools/pipswap-sim.js` sets moves with).

| Tier | World 6 casual mean (min-max) | World 7 | World 8 |
|---|---|---|---|
| easy | 31 (10-50) | 63 (55-71) | 61 (49-73) |
| medium | 19 (2-31) | 39 (33-46) | 42 (34-51) |
| hard | 17 (4-31) | 31 (21-38) | 33 (29-38) |
| boss | 5 (1-8) | 7 (6-8) | 6 (4-8) |

| Level | Id | Name | Goals | Moves | Casual % | Human % | 2 stars at | 3 stars at |
|---|---|---|---|---|---|---|---|---|
| 141 | 155 | The trunk | trunk | 14 | 57 | 69 | 8 | 11 |
| 142 | 156 | Two colours | trunk | 27 | 64 | 74 | 13 | 19 |
| 143 | 157 | Blast it open | trunk | 30 | 73 | 81 | 27 | 28 |
| 144 | 158 | Red row | trunk | 24 | 50 | 75 | 14 | 17 |
| 145 | 159 | Felt and trunks | trunk, felt | 41 | 68 | 85 | 17 | 24 |
| 146 | 160 | Top and bottom | trunk | 37 | 56 | 76 | 21 | 27 |
| 147 | 161 | Stacked trunks | trunk | 22 | 49 | 81 | 10 | 15 |
| 148 | 162 | Blue for blue | trunk, collect blue 15 | 30 | 65 | 84 | 13 | 18 |
| 149 | 163 | Trunk wall | trunk | 47 | 56 | 95 | 22 | 30 |
| 150 | 164 | Knotted latch | trunk, knot | 49 | 73 | 81 | 23 | 29 |
| 151 | 165 | Attic beams | trunk | 24 | 34 | 53 | 7 | 11 |
| 152 | 166 | Round window | trunk | 19 | 40 | 57 | 6 | 11 |
| 153 | 167 | Under the eaves | trunk | 26 | 44 | 71 | 9 | 13 |
| 154 | 168 | Hat boxes | trunk | 35 | 51 | 56 | 13 | 21 |
| 155 | 169 | Rafters | trunk | 33 | 39 | 51 | 10 | 17 |
| 156 | 170 | Dusty trunks | trunk, lint | 27 | 34 | 62 | 10 | 15 |
| 157 | 171 | Bobbins in the attic | trunk, bobbin 2 | 22 | 33 | 51 | 8 | 12 |
| 158 | 172 | Damp attic | trunk, mildew | 23 | 30 | 64 | 7 | 11 |
| 159 | 173 | Trunk orders | trunk, make 2 Snaps | 45 | 38 | 66 | 18 | 28 |
| 160 | 174 | The attic | trunk, felt | 25 | 29 | 61 | 8 | 13 |
| Boss 1 | 175 | The Locked Trunk | make a Zip, trunk, felt | 18 | 4 | 26 | 2 | 4 |
| Boss 2 | 176 | Moths in the Attic | trunk, felt | 26 | 8 | 19 | 4 | 6 |

World 8 sits on World 7 a tier (the last world, so World 7's level, not World 6's dip). Hat boxes (51) is 5 points over
the band's top medium level (46); lowering its moves would push the human bot under its test band, so it stays.
Bosses: `tools/pipswap-boss.js 175 176 --tune --write` (human about 22%), solver lines in tests/data/pipswap-boss-lines.json
(175: 6 swaps, 12 left; 176: 9 swaps, 17 left).

## Mocks and shots

- `mock-static.html` (`mock-static-390.png`, `mock-static-320.png`): the locked card and level 141's board.
- `mock-animated.html` + `.js` (`anim-open.png`, `anim-shut.png`): a red line opens the red trunk; yellow by the blue
  trunk does nothing.
- Real build: `after-locked-*.png`, `after-card-*.png`, `after-map-*.png`, `after-play-*.png`, `after-end-*.png` (390, 320).

## Left / known

- `sw.js` precache: the integrator adds the 3 new files (tests/logic-structure.test.js fails until then).
- `js/link-collect.js` swapBoss(w) formula (141 + 2(w-1)) is right for worlds 1-7 only; World 8's bosses are 175/176.
  Nothing uses swapBoss(8) today.
- Daily levels never use trunks.
