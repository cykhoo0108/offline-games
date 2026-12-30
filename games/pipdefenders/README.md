# Pip Defenders

A solo hero card game (Card games, v1.131.0). One small house hero against one villain. Beat the villain's two stages before its main scheme fills with mess, and before your HP runs out. The rules follow a well-known co-op hero card game; all names, words, art and card layout are our own. Design: `offline-apps-design/hero-cards/README.md`.

## Files

Plain scripts, no modules and no build step. `index.html` loads them in this order and `sw.js` precaches each one.
In Node (tests, tools) `require('games/pipdefenders/pipdefenders.js')` loads `data/cards.js` too.

| File | What |
|---|---|
| `data/cards.js` | `P` player cards, `H` heroes (two sides, preset deck, rival, chore), `E` encounter cards, `V` villains (main scheme, 3 stages, set), `HOUSE`, `EXPERT`, `ASPECTS`. |
| `pipdefenders.js` | The rules only. No DOM. `newGame`, `act(S, a, { manual })`, `advance`, `moves`, `canPlay`, `payOk`, `targets`, `valid`. |
| `art.js` | `PipArt`: every picture as soft-3D SVG (gradients, a floor shadow), the mess dial. |
| `ui.js` | Home, the board, sheets, close-ups, the Library, effects canvas, save. Test hooks `window.PDUI`. |
| `learn.js` | Learn to play: the set first turn (`setup`), the 8 steps and their checks. Pure. |
| `learn-ui.js`, `learn.css` | Learn to play: the first-open offer, the step bubble and the ring. |
| `pipdefenders.css`, `index.html` | The page and How to play. Light and dark from the app theme; reduced motion turns effects off. |

## Learn to play

A guided first turn (gamer review DEF-2). First open (`og.pipdefenders.learn.v1` unset, no game in progress): "New here?
Learn in 1 minute." (Show me / Skip). Replay: **Learn to play** in How to play and in the game menu. Tin Knight vs Dust
King with a set hand, HP 6 and a set encounter top (boost Crumb Trail, then a Lost Sock): your hand, tap Toy Soldier,
pay with Tin Can, Pay, Rest, End turn, watch the villain phase, the Lost Sock. Then "You're ready!" and Play (a new
game with your picks). Only the ringed thing takes a tap. No save, no stats (`ui.js` hooks: `learnHook`, `PDUI.learn`).
Tests: `tests/logic-pipdefenders-learn.test.js`, `tests/e2e-pipdefenders-learn.js`.

Text floor (DEF-2): no text under 14 px (`--fs-play`), checked in both tests. The hand hides the card type label (the
colour strip, the close-up and the aria text keep it), and at 320 px the small card picture.

## Rules in short

| Part | Rule |
|---|---|
| Sides | Start on the alter-ego (hand 6, Rest). Flip once a turn, free. Hero side: Swing, Tidy, Block (hand 5). |
| Paying | Discard other cards; each icon pays 1 (Button, Pin, Bead; Star = any). `need`: one icon of a type. |
| Used | Swing, Tidy, Rest and Block use the hero. Allies too. All ready again at End turn, after drawing up to hand size. |
| Allies | After Swing or Tidy an ally takes the harm printed beside it (consequential damage). 3 at most. |
| Villain phase | Main scheme +accel (+side schemes, + encounter reshuffles), the villain (boost card) and each minion swing (hero side, may Block) or scheme (alter-ego), then 1 encounter card (+1 per player deck reshuffle). Surge reveals one more. |
| Stages | Quick Duel: I only (see below). Standard: I then II. Expert: II then III, plus `EXPERT` (5 cards). A stage's `on` runs when it comes in (Stomp, Tough). |
| Lose | Main scheme full, or hero HP 0. |
| Chores | One per hero, in the encounter deck. Pay 2 to remove it for good, or take the effect. |
| Rivals | Old Grudge brings the hero's rival minion + side scheme and shuffles 2 rival treacheries in; again = surge. |
| Undo | Inside your turn, until a card is drawn or revealed (`S.hist`, 12 deep). |

Hero powers: Tin Knight (Shield Up: after a Block, Tough, and once a round 1 back at the attacker) / Wind-Up (Key Turn: draw 1 if no Tough); Fold Ninja (Paper Cut: 1 to a minion after a Swing) / Scrap Note (Doodle: see the top encounter card, may bottom it); Kitchen Witch (Stir: an ally's first Tidy each round takes 1 more) / Old Ladle (Pantry: the round's first ally costs 1 less).

The design's demo-only tweaks: Toy Soldier stays HP 2 with no Spiky, Dust Bunny has no Pouncy. Tin Knight's Shield Up hits back 1 instead (the sim needed it).

## Save

`og.pipdefenders.v1` = `{ v: 1, run, best }`. `run` is the whole state (JSON, seeded random number kept in it), saved after every action and every villain step; `null` when the game ends. `best['hero-villain-mode'] = { w, l }`. `og.pipdefenders.settings` = `{ hero, villain, mode }`. Stats id `pipdefenders` (level = mode; sums: wins per hero, Expert wins).

## Balance

`node tools/pipdefenders-sim.js 200 --jobs 2` (greedy bot in `tools/pipdefenders-bot.js`: pays with its cheapest cards, Tidies when the scheme is near full, hits small minions first, Rests when low). Targets: Standard 55-75 %, Expert 20-40 %. v1.131.0, 500 runs a row:

| Hero | Villain | Standard | Expert |
|---|---|---|---|
| Tin Knight | Dust King | 75.4 | 36.0 |
| Tin Knight | Lady Mildew | 55.8 | 36.6 |
| Fold Ninja | Dust King | 67.2 | 23.0 |
| Fold Ninja | Lady Mildew | 70.6 | 33.6 |
| Kitchen Witch | Dust King | 65.2 | 34.2 |
| Kitchen Witch | Lady Mildew | 67.2 | 31.4 |

## Quick Duel

Gamer review DEF-1: a mode for a five-minute session. Home's mode picker shows Quick Duel, Standard and Expert,
each with a time label. Mode id `quick` (`og.pipdefenders.settings` mode, `best['hero-villain-quick']`, Stats level
`quick`; it never counts as an Expert win). Rules (`QUICK` in `data/cards.js`):

- Villain stage I only, its HP times the hero's `hp` (rounded). Breaking it wins.
- The main scheme is the hero's `less` shorter, and gains `accel` (1) more mess each round.
- Per hero, since a short game favours Tin Knight's early hits and slows Kitchen Witch's ally build:
  Tin Knight hp 0.6 / less 7, Fold Ninja 0.6 / 3, Kitchen Witch 0.45 / 3.
  So Dust King I is HP 11 / 11 / 9, Lady Mildew I HP 10 / 10 / 8.

`node tools/pipdefenders-sim.js 200 --jobs 2 --mode quick` (200 runs a row; target 55-75 %, about 6 rounds):

| Hero | Villain | Quick win % | Avg rounds |
|---|---|---|---|
| Tin Knight | Dust King | 57.5 | 6.3 |
| Tin Knight | Lady Mildew | 63.0 | 6.8 |
| Fold Ninja | Dust King | 71.0 | 5.3 |
| Fold Ninja | Lady Mildew | 73.0 | 5.2 |
| Kitchen Witch | Dust King | 65.0 | 5.7 |
| Kitchen Witch | Lady Mildew | 66.5 | 6.6 |

Time labels: the bot's average rounds a game over all 6 matchups (200 seeds each) are Quick 5.9, Standard 19.2,
Expert 18.8 (Expert wins 21.1), with about 6 player actions a round in every mode. At about 45-50 s a round for a
person (6 taps-with-paying plus the villain phase), that is ~5, ~15 and ~15 min. Standard and Expert play exactly as
before (`logic-pipdefenders.test.js` pins their bot results; the sim rows did not change).

## Tests

`tests/logic-pipdefenders.test.js` (rules, pay, stages, mess loss, chores, boost, rivals, undo, save, Quick Duel, the bot finishes every matchup) and `tests/e2e-pipdefenders.js` (a full game won and one lost through the page's own buttons, 390 and 320, light and dark, reduced motion, Quick Duel picked on Home with its time labels and played to an end, 0 outside requests, 0 console errors).
