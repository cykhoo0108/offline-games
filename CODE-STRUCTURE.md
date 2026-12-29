# Code structure: house rules for every game

The app is plain HTML, CSS and JavaScript with no build step: each file is loaded by a `<script>` or `<link>` tag
and cached by `sw.js`. So the code is split by hand, by job, into files a person can read in one go.
No bundler, no npm dependencies, no `import`: the pages load classic scripts.

`tests/logic-structure.test.js` checks the rules marked **(test)**.

## 1. Folder layout

One folder a game, `games/<id>/`. Files by job:

| Job | Where | Rules |
|---|---|---|
| Page | `index.html` | Markup only: screens, buttons, SVG icon symbols. No big inline blocks **(test)**. |
| Logic | `<id>.js`, or `logic/*.js` when it is big | The rules. Pure: no `document`, `window` state, `localStorage` or timers. Runs in node for tests and sims. |
| Data | `data/*.js`, `lists/*.js` | Tables only (levels, words, clues, foes). No logic. |
| Screens | `<id>-ui.js`, or `ui/*.js` | Reads the logic, draws the DOM, handles taps, saves. One screen or concern a file. |
| Effects | `<id>-fx.js`, `ui/fx.js`, `*-art.js` | Motion and drawings only. Off with the Effects switch and reduced motion. Reads no rules it could change. |
| Styles | `<id>.css`, or `css/*.css` | Linked in order after `../../css/common.css`. |

Good examples: `games/bugpath/` (`bugpath.js`, `data/`, `ui/`) and `games/dice/` (`logic/`, `meta/`, `ui/`, `css/`).
Shared code for every game lives in `js/` (one job a file: `app.js`, `stats.js`, `run.js`, `fx.js`, `theme.js`).

## 2. One module a concern

Every file is one IIFE that adds to one namespace object. A logic file also exports it for node:

```js
// Pip Example rules. Pure logic (no DOM), loaded by the page and by tests/logic-example.test.js.
(function (root) {
  'use strict';
  var E = {};
  E.newGame = function (seed) { /* ... */ };
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
  else root.Example = E;
})(typeof window !== 'undefined' ? window : globalThis);
```

A file that needs another logic file reads it the same way in both places:
`var D = root.Dice || (typeof require === 'function' ? require('./dice.js') : null);`

### A namespace in several files

When one namespace is too big for one file (Pip Climb's rules), split it into parts that load in a fixed order:

- **Part 1** makes the object and sets the global (`root.Dice = D`, or `module.exports = D`).
- **Later parts** take it: `var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;`
  and add to it. Each part starts with a comment line: what it holds.
- **Private helpers used by several parts** go on a non-enumerable `D._p`
  (`Object.defineProperty(D, '_p', { value: {} })`), so `Object.keys(D)`, saves and JSON do not change.
  A part copies the ones it uses at its top (`var mix = priv.mix`). Functions are put on `_p` at the top of the
  part that defines them (they are hoisted); values at its end.
- **Load order**: code that runs while a part loads may use earlier parts only. A later part's function may be
  called from inside a function (by then every part has loaded): `function late() { return priv.late.apply(this, arguments); }`.
- **A node entry** keeps the old file name and loads the parts in order, so `require('../games/dice/dice.js')` in
  tests and tools never changes. Its `PARTS` list and the page's script tags must match **(test)**.

### Screens in several files

The same pattern, on `window.<Game>UI` (Pip Climb `window.DiceUI`, Bug Path `window.BugPathUI`). A value that
changes (the run, the lifted die, the open tab) lives on the shared state object and is always read as `ui.S`,
`ui.sel`; a fixed value or a function is copied once at the top of a file. Only the last part starts the page.

## 3. Sizes

- Aim for **code files under about 40 KB**. Hard cap **80 KB** **(test)**.
- **Data-only files are exempt**, by name in `DATA` in `tests/logic-structure.test.js`: `js/words/words-data.js`,
  `js/changelog-old.js`, `games/codewords/clues.js`, `games/codewords/lists.js`, `games/dice/dice-words.js` and `games/hive/common.js` (generated),
  and every file in a game's `data/` or `lists/` folder. A data file holds tables only.
- **The shrinking list** (`BIG` in the same test): code files that were over the cap when these rules came in.
  Each one's cap is its size then, in bytes, so it can only shrink. When you split one, lower or drop its line;
  never raise it. The test fails when a listed file grows, or when it is under 80 KB and still listed.
- Third-party files (`js/vendor/`) and `tests/`, `tools/` (not shipped) are not checked.

## 4. Pages are markup

No inline `<script>` or `<style>` block over about 2 KB in a page **(test)**: every game page, and the home
page, What's new, Stats and credits too (the home page's styles are `css/menu.css`): put it in a `.js` or `.css`
file next to the page. A tiny inline snippet is fine. Generated, unshipped pages (`games/dice/glossary.html`,
gitignored) are not checked.

## 5. Adding a file

1. Add its tag to the page, in load order (a later file may use earlier ones while it loads, never later ones), then run
   `node tools/defer-meta.js`: it makes every tag in `<body>` `defer` and moves the shared meta files after the game (see 8).
2. Add it to `PRECACHE` in `sw.js` (one `'./path',` line, anywhere; a game's files next to that game's) and bump
   `CACHE_VERSION` (see README, Ship an update). The test fails if a page loads a file that is not precached, or if
   a precached file does not exist **(test)**. Each game's browser test also checks offline play; Pip Climb's checks
   that every script and style the page loads is in the cache.
3. Last, after every other change (posters too): `node tools/sw-files.js`. It writes `sw-files.json`: each
   precached file's hash, size and games. `tests/logic-sw.test.js` fails until it has run **(test)**.
   Merging two builds: take either `sw-files.json` and run the tool again.
4. A logic file: require it from its test (`tests/logic-<game>.test.js`). If it is a part of a namespace, add it to
   the node entry's `PARTS` instead.
5. A test that reads source text (to check a string is there) reads every file of the folder, not one file name.

## 6. Splitting a big file with no change

1. Cut at top-level statements only, keep every statement as it was and in the same order. Do one move a commit.
2. Prove nothing changed: the namespace object has the same keys in the same order, the same values and the same
   function text as before; seeded sims print the same numbers; the logic and browser tests pass.
3. Keep public names, global names, save keys and file names other code requires.

How Pip Climb was split, and what is left (Phase 2), is in `offline-apps-design/code-structure/`.

## 7. How the service worker caches (v1.250.0)

`sw.js` holds the list (`PRECACHE`) and the events; `sw-plan.js` is its pure logic (tested in node);
`sw-files.json` is written by `tools/sw-files.js`.

- **Groups.** A file in `games/<id>/` belongs to that game. A file outside `games/` is the **shell** (Home, menus,
  What's new, Stats, Passport, Town, shared css/js), unless only game pages load it by tag and no shell file names
  it: then it goes with those games (`js/words/words-data.js` with the word games). A file the manifest does not
  know yet goes by its folder.
- **First install**: the shell. Then Home asks for My games (`CACHE_GAMES`), and each game page asks for its own
  game when it opens (`js/app.js`). A game's page is stored after its files.
- **Updates**: the new worker caches the shell plus every game the old cache had (all of them after Configuration >
  Make all games work offline). A file whose hash did not change is copied from the old cache; only new and changed
  files are downloaded. The old cache is deleted only on activate, after the new one is complete.
- A stale `sw-files.json` (its `version` is not `CACHE_VERSION`) is never trusted: every file is downloaded, as before.
- `./x/` and `./x/index.html` are one cache entry and one download. Keep the folder lines in `PRECACHE`: tests read them.
- Offline, a game never opened goes to `offline.html` ("needs the internet once").
- Browser test: `tests/e2e-sw-delta.js` (counts every byte the worker downloads).

## 7. Small screens (v1.251.0)

- **Fit**: on 320 x 568 and 390 x 664 the board and the keys for every move fit with no scroll
  (`tests/e2e-smallscreen.js`). Use `@media (max-height: 700px)` for short phones; a tall board can keep its keys in
  a `<div class="key-dock">` (sticky at the bottom there, no effect elsewhere).
- **At most 4 buttons under a board**, More last. Mark the rest `data-more="new|restart|daily|code|random|share|opt|learn|fx"`
  and the row that gets More `data-more-row`, and load `../../js/more.js` before `app.js`. The sheet's order is fixed.
- **Text**: never under 12 px. Use `var(--fs-min)`, `--fs-sm` or `--fs-play` (14 px, text you must read to play)
  **(test: `tests/logic-fontfloor.test.js`)**. SVG text in user units: `/* fs-ok: why */` on the line.

## 7b. iPad sideways (v1.262.0)

- `css/wide.css`, linked last: on a landscape screen at least 900 x 600, `<main class="... wide-2">` becomes a grid with
  the `.wide-board` part on the left (size it from `--wide-board`, keep its ratio) and every other part in a
  `--wide-panel` column. Phones never match. Add a game's own block there, not in its phone CSS
  (`tests/e2e-ipad.js`).

## 8. Pages: CSP and script tags (v1.251.3)

- **Every page** has the same `<meta http-equiv="Content-Security-Policy">` right after `<meta charset>`: scripts, pictures,
  fonts and fetches from the app only, no inline script, no `on...=` handler, no `javascript:` link, no `eval`
  **(test: `tests/logic-pages.test.js`)**. `style-src` keeps `'unsafe-inline'`: pages and screens use `style="..."` widely.
  A small inline job goes in a `.js` file next to the page (`stats/redirect.js`, `js/offline-page.js`).
- **Every `<script>` in `<body>` is `defer`**, written by `tools/defer-meta.js` **(test)**. A meta CSP tag stops Chrome's
  preload scanner, so plain tags would load one at a time (Pip Climb's first visit took twice as long). Deferred tags load
  in parallel and run in order, after the page is parsed, before `DOMContentLoaded`. `theme.js` in `<head>` stays plain.
  While they run, `document.readyState` is `'interactive'`: to wait for later files, test `!== 'complete'` and listen for
  `DOMContentLoaded`, never a 0 ms timer.
- **Game first**: on a game page and Home the Linked games files (Passport, Collection, toasts, looks art, mail) run last.
  A game that reads one of them while it starts is in `NEEDS` in `tools/defer-meta.js`, so those stay in place.
  `Stats.record` before the Passport has run pays it at `DOMContentLoaded`. `tests/e2e-pages.js` opens every page at 390 and
  320 (no error, no CSP violation, no outside request, the Passport ran); `tools/page-perf.js` measures load on a slow phone.
