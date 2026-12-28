# Pip Porch

Talk cards. Read a card out, answer it, listen. No points, nobody wins. Our own talk-card game: own name, own
level names, own questions, own art (inspired by question-card party games; none of their names or card text).

Folder `games/porch/`, menu group **Two players** (it seats 2 to 8, and has a Solo journal). Back to the
[main README](../../README.md). Design and mocks: `offline-apps-design/new-ideas/IDEAS.md` (Part 1) and
`offline-apps-design/new-ideas/porch/` (NOTES.md, mock.html, anim.html, shots/; build shots in build/).

## How it plays

| Part | Rule |
|---|---|
| Levels | **First Look** (guess about the one who reads the card out; they say how close), **Open Up** (share about you), **Look Back** (about this talk and each other). 10 / 10 / 6 cards, then the ending card. |
| Turns | Pass the phone: one reads, the next answers; Next passes it on (the one who answered reads next). Hold Next, or tap **Pass to someone** (3+ names), to pick who answers the next card. |
| Level change | A stop between levels: **Start Open Up**, or **A few more** (3 more cards). **Next level** moves on any time. **Levels in order** off: tap a level bar to jump. |
| Wild | About 1 card in 7 (after at least 3 questions, by the 6th question), never the first or last card of a level, never two in a row. A Wild keeps the turn: **Both answer** and **Swap** are for the next card. **Quiet minute** has a 30 s ring that starts on its button. 9 Wilds (`data/wilds.js`). |
| Skip | On every card. No reason, no count anywhere. A skipped card is not counted; a skipped Wild gives a question. |
| Face to face | 2 names, phone flat: the card shows twice, the far copy upside down with its own Skip. |
| Solo journal | One Open Up card a day (the same all day; **Pick another card**), a note or **No note**. Notes only in `og.porch.journal.v1`; Earlier lists them by date; **Delete all notes** (with a confirm) clears them. No lock in v1. |
| Answer timer | Off at first; on: a 60 s count on each question, just a nudge. |

## Decks and safety

- `data/questions.js`: 62 cards a level (186). Tags: `a` Adults only (love, money, loss, work), `d` deep.
  **Family** (148 cards) is every card without `a`; **Adults** is all of them. **Soft mode** (on at first) hides `d`.
- Ids are the level and the place in its list (`l2.14`): add new cards at the end of a list, never reorder.
- No typing in a talk; typing only in the journal. Notes never leave the phone: no network, no share button.

## Passport and Stats

- `Stats.record('porch', ...)`: a finished talk (level `pass` or `face`, extra `cards`, `talks`), a journal day
  (level `journal`, extra `journal`, `notes`, and `days` for the Passport). Stats page: played, Talks finished, Cards
  answered, Journal days, Journal notes saved. Never note text.
- **Stamp only** (`STAMP_ONLY` in `js/link-data.js`, `stampOnly` in `js/link.js`): the first finished talk, or the
  3rd journal day, lands the Pip Porch stamp with 0 Pennies; nothing else pays here. It does not hold back the Two
  players page.
- The stamp opens the **Porch Lamp** card back (setup switch; it shows as a card is dealt).

## Files

| File | Job |
|---|---|
| `index.html` | Markup: setup, talk, level change, end, journal, How to play, Pass to, confirm |
| `porch.js` | Pure rules (node): deck pools, newTalk, draw / next / skip / levels / pick / passTo, summary, clean; journal day card, notes, days |
| `data/questions.js`, `data/wilds.js` | The cards (data only) |
| `porch-art.js` | Icons, decorations (lights, lamp, rail, mug, plant), card backs, the stamp |
| `porch-fx.js` | Deal and flip, Wild stars and wobble, level ring, stamp thump; off with Effects and reduced motion |
| `ui/core.js` | Shared state (`window.PorchUI`), saves (`og.porch.v1`), views, toast, confirm |
| `ui/setup.js`, `ui/talk.js`, `ui/journal.js` | One screen each (talk.js also the level change and the end) |
| `ui/main.js` | Starts the page: buttons, keys (N next, S skip), hold Next |
| `css/porch.css`, `css/setup.css`, `css/talk.css`, `css/journal.css` | Styles by part |

Tests: `tests/logic-porch.test.js`, `tests/e2e-porch.js` (390 and 320, light and dark).
Light and dark follow the app theme.
