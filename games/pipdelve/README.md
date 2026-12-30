# Pip Delve

A solo dungeon crawl with one deck of cards. Card games group, Daily.

Pip Delve plays by the rules of **Scoundrel** by Zach Gage and Kurt Bieg (credited on the credits page). The name,
every word and every card drawing are this project's own. Design and mocks: `offline-apps-design/new-ideas/dungeon-deck/`.

## Rules

- 44 cards: a deck without the red J, Q, K and A. Spades and clubs are monsters (2-14), diamonds weapons (2-10),
  hearts potions (2-10). 20 health, never above 20.
- A room is 4 cards. Pick 3 in any order; the 4th stays as the first card of the next room. When the deck is empty,
  the last cards are all played.
- Run past a room: all 4 to the bottom of the deck, before the first pick, never two rooms in a row, not when the deck
  is empty.
- Weapon: replaces the old one and the monsters on it. Monster: bare hands lose its value; with the weapon lose
  `monster - weapon` (at least 0) and it goes on the weapon. A weapon that has slain a monster only fights monsters
  lower than the last one it slew.
- Potion: heals its value. Only the first potion of a room heals; a second is thrown away.
- Win: score = health left, plus the last potion's value when health is full and the last card was a potion (30 at
  best). Loss: health (0 or less) minus every monster not yet slain.
- **Easy** (for new players): 28 health, and the monster Kings and Aces stay out (40 cards). The first deal ever asks
  Easy or Normal; the pick is kept, and the **Mode** button in the info row switches it (a mid-deal switch counts from
  the next deal).
- **Daily** (v1.276.0): one deal a day, the same for everyone, on Easy rules. **Hard Daily** (in More) is its own
  deal on Normal rules. Both can be won: `logic/solve.js` steps the date hash (`date + DELVE + n`) until its solver
  wins the deal (see Daily below). Stats keep them apart (levels `daily`, `dailyhard`).
- Best score is the best win: a loss records no score, so the end panel says "No win yet" instead of a minus best.

## Files

| File | Job |
|---|---|
| `logic/core.js` | The rules, pure (window.Delve; node tests and sims) |
| `logic/solve.js` | The solver (`D.solve`: a depth-first search that keeps lost states) and the daily deal (`D.dailyCode`) |
| `ui/art.js` | Card pictures drawn in code (slime, imp, horned brute, crowned; dagger, sword, great sword; flask) |
| `ui/fx.js` | Card flights, shakes, the -6 / +5 floats, the deal flip. Off with Effects or reduced motion |
| `ui/play.js` | The screen: taps, the fight choice, the potion ask, run past, codes, save, stats, sounds, end panel |
| `css/base.css`, `css/cards.css`, `css/play.css` | Page and board, cards, room and weapon row |

Save: `og.pipdelve.v1` = `{ code, mode, daily, moves, over, won, recorded, easy, row }`; the game is rebuilt by replay.
No save means no deal was ever dealt: the page then asks Easy or Normal (`#mode-ov`) before the first deal.
Links: `?p=D-01234` opens a deal, `?daily` today's deal.

## Balance (tools/pipdelve-sim.js, 500 deals)

| Bot | Normal | Easy |
|---|---|---|
| beginner (rules of thumb, slips) | 0.0% | 16.4% |
| casual (plans the room, slips 15%) | 0.4% | 51.0% |
| careful (plans the room) | 2.4% | 86.0% |

Normal is the real game, and it is hard. Easy gives a casual player about 1 win in 2 (v1.272.0; it was 25 health, no
Aces: casual 12.4%, careful 40.4%).

## Daily (v1.276.0; `node tools/pipdelve-sim.js --daily`, 365 dates of 2027, 5 plays a deal)

The code is the FNV hash of `date + 'DELVE' + n` (n = 0 is the old code), stepped until `D.solve` wins the deal in
that mode within `D.DAILY` states (Easy 20000 a try, Normal 2000; at most 1000 steps). A win comes with its moves,
so a found deal is a proof. The page runs the steps 40 ms at a time and keeps the day's codes in `og.pipdelve.daily`.

| Bot | Daily (Easy) | Hard Daily (Normal) |
|---|---|---|
| beginner | 19.5% | 0.1% |
| casual | 54.0% | 0.9% |
| careful | 90.1% | 9.9% |
| steps (median / max) | 0 / 3 | 69 / 697 |
| search on this machine (mean / max) | 8 / 107 ms | 460 / 2974 ms |

`tests/pipdelve-daily-steps.json` holds each 2027 date's step (`node tools/pipdelve-daily-steps.js` writes it);
`tests/logic-pipdelve-daily.test.js` replays a win for all 730.

## Tests

`tests/logic-pipdelve.test.js` (rules) and `tests/e2e-pipdelve.js` (taps at 390 and 320, light and dark, offline).
