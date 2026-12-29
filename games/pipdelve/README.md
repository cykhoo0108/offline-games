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
  the next deal). Daily deals are always Normal.
- Best score is the best win: a loss records no score, so the end panel says "No win yet" instead of a minus best.

## Files

| File | Job |
|---|---|
| `logic/core.js` | The rules, pure (window.Delve; node tests and sims) |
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

## Tests

`tests/logic-pipdelve.test.js` (rules) and `tests/e2e-pipdelve.js` (taps at 390 and 320, light and dark, offline).
