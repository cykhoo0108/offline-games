# Pip Porch

Talk cards. Read a card out, answer it, listen. No points, nobody wins. Our own talk-card game: own name, own
level names, own questions, own art (inspired by question-card party games; none of their names or card text).

Folder `games/porch/`, menu group **Two players** (it seats 2 to 8, and has a Solo journal). Back to the
[main README](../../README.md). Design and mocks: `offline-apps-design/new-ideas/IDEAS.md` (Part 1) and
`offline-apps-design/new-ideas/porch/` (NOTES.md, mock.html, anim.html, shots/; build shots in build/); v2 (Group, categories, 601 cards): `porch/v2/`.

## How it plays

| Part | Rule |
|---|---|
| Levels | **First Look** (guess about the one who reads the card out; they say how close), **Open Up** (share about you), **Look Back** (about this talk and each other). 10 / 10 / 6 cards, then the ending card. |
| Play style | Pass the phone has two (v1.249.0). **Group**: one reads, everyone answers in turn from the reader's left (Next steps through the round, "Next: Ana"); the reader answers last, unless the card is about them (First Look, or it says I / me / my: then they listen); then the next seat reads. **Pairs**: one reads, the next answers; the one who answered reads next. Not picked yet: Group for 3+ names, Pairs for 2. Hold Next, or tap **Pass to someone** (3+ names), to pick who answers (Pairs) or who reads (Group) next. |
| Level change | A stop between levels: **Start Open Up**, or **A few more** (3 more cards). **Next level** moves on any time. **Levels in order** off: tap a level bar to jump. |
| Wild | About 1 card in 7 (after at least 3 questions, by the 6th question), never the first or last card of a level, never two in a row. A Wild keeps the turn: **Both answer** and **Swap** (Pairs only) and **You go first** (Group only) are for the next card. **Quiet minute** has a 30 s ring that starts on its button. 12 Wilds (`data/wilds.js`): `style` deals one in one style only; `group` is its text in Group (no 'the one who asked'). |
| Skip | On every card. No reason, no count anywhere. A skipped card is not counted; a skipped Wild gives a question. |
| Face to face | 2 names, phone flat: the card shows twice, the far copy upside down with its own Skip. |
| Solo journal | One Open Up card a day (the same all day; **Pick another card**), a note or **No note**. Notes only in `og.porch.journal.v1`; Earlier lists them by date; **Delete all notes** (with a confirm) clears them. No lock in v1. |
| Answer timer | Off at first; on: a 60 s count on each question, just a nudge. |

## Decks and safety

- `data/questions.js`: 601 cards (v1.249.0; 197 / 207 / 197 a level). Each is `[text, tags, category]`. Tags: `a` Adults
  only (love, intimacy, money, loss, work), `d` deep. **Family** (403 cards, 133-135 a level) is every card without `a`;
  **Adults** is all of them. **Soft mode** (on at first) hides `d` (Soft Family still 112-119 a level).
- Categories (`CATS`, 14): Childhood, Family, Friends, Everyday & Tastes, Fun & Silly, Dreams, Work & Money, Culture &
  Travel, Beliefs & Values, Faith / Christianity, Fears & Hard times, Each other, and Adults only Love & Romance and Intimacy (every card `a`).
  Setup's **Categories** chips turn them off (all on at first but the opt-in ones; `set.off`). A level with fewer than `NEED` (20 / 20 / 12)
  cards on is short: the off `FILL` topics (Fun, Everyday, Childhood, Dreams, Culture) come back one at a time until it
  is not, and setup and the level change say so. Never another off topic. The journal uses the on categories too.
- **Faith / Christianity** (`faith`, v1.278.0; 25 / 32 / 15 cards, 22 / 24 / 13 in Soft Family): by and for Christians
  sharing (prayer, church life, Bible stories, Christmas and Easter, doubt, grace, serving). Never preachy, never about
  other faiths, no politics. No `a` cards. It is **opt-in**: `off: true` in `CATS` puts it in `P.OFF_AT_FIRST`, and
  `P.firstOff(off, seen)` adds it to a save's `off` unless the save's `set.seen` already knows it (a new or older save:
  off; a player's own pick is kept). **All on** leaves it as picked. Faith alone fills every level, no top-up.
- **Dreams** New Year cards (v1.284.0, 10 / 14 / 6 at the end of each list, no `a`; 5 `d`): the year ahead,
  resolutions kept or broken, a habit to start or stop, a word for the year, a goal for this week / month / five years.
- First Look cards speak as the reader (I, me, my); Open Up cards never do (so the reader answers too in Group).
  Intimacy cards are tasteful and suggestive, never graphic. Most cards are universal; Culture & Travel names many places.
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
| `porch.js` | Pure rules (node): deck pools and categories (pool, levelPool, short), newTalk, draw / next / skip / levels / pick / passTo, Group order and who, summary, clean; journal day card, notes, days |
| `data/questions.js`, `data/wilds.js` | The cards (data only) |
| `porch-art.js` | Icons, decorations (lights, lamp, rail, mug, plant), card backs, the stamp |
| `porch-fx.js` | Deal and flip, Wild stars and wobble, level ring, stamp thump; off with Effects and reduced motion |
| `ui/core.js` | Shared state (`window.PorchUI`), saves (`og.porch.v1`), views, toast, confirm |
| `ui/setup.js`, `ui/talk.js`, `ui/journal.js` | One screen each (setup: play style, categories; talk.js also the Group round, the level change and the end) |
| `ui/main.js` | Starts the page: buttons, keys (N next, S skip), hold Next |
| `css/porch.css`, `css/setup.css`, `css/talk.css`, `css/journal.css` | Styles by part |

Tests: `tests/logic-porch.test.js`, `tests/e2e-porch.js` (390 and 320, light and dark).
Light and dark follow the app theme.
