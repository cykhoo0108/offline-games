# Testing Pip Games

Run from the repo root. Nothing here is shipped. Run one suite at a time on the shared build machine, keep temp
files and browser profiles under `$KIROCREW_SCRATCH` (not `/tmp`), and stop any server you start.

The browser suites need Playwright and a Chromium:

```sh
export NODE_PATH=<dir with node_modules/playwright>
export E2E_CHROME=<chromium or chrome-headless-shell>   # optional: suites that read it skip Playwright's own download
```

Every e2e server binds 127.0.0.1 on a free port (`tests/e2e-port.js`: `E2E_PORT` if free, never 8765 or 8000).

## Before a release: the gate

```sh
node tools/release-check.js            # logic suite, then the smoke e2e; exit 0 only if both pass
```

`--jobs N` sets logic files at a time (default 2) and smoke pages at a time (default 4).

## Logic tests

```sh
node --test --test-concurrency=2 --test-reporter=./tests/short-reporter.mjs tests/*.test.js
```

- Prints each failure and one line: `logic: <n> pass, <n> fail, <n> files, <s> s`. About 10 minutes at 2.
- One file: `node --test --test-reporter=./tests/short-reporter.mjs tests/logic-words.test.js`.
- A timing test that fails under load: rerun that file alone before you trust it.

## Smoke e2e (every page)

```sh
node tests/e2e-smoke.js [--jobs 4] [--only sudoku,home]
```

- Reads the games from the app's own list (`js/menu/games.js`, `MenuParts.GAMES` on Home), so a new game is in it
  with no edit. Also Home, Passport, Stats, Town, What's new and Credits.
- Each page at 390 x 664 and 320 x 568, light, and dark unless the page is light only
  (`<html data-theme-only="light">`). Fails on a console error, an uncaught error, a failed or 400+ request, a
  request off 127.0.0.1, or a `games/` folder that is not in the game list.
- Last line: `e2e-smoke: 224 pass, 0 fail, 61 pages (55 games), 224 loads, 0m35s`.

## One game's e2e

```sh
node tests/e2e-<game>.js [outDir] [shotsDir]          # e.g. tests/e2e-sudoku.js, tests/e2e-pipparade-chute.js
```

- Prints `PASS` / `FAIL` lines (some suites only `FAIL` lines and a total). Exit code 1 on any FAIL.
- `tests/e2e-piprails-*.js` are parts of `tests/e2e-piprails.js`; `tests/e2e-port.js`, `tests/e2e-pq-util.js` and
  `tests/e2e-more.js` are helpers. Run `tests/e2e.js` for the home page and the shared parts.
- `tests/e2e-dice.js` runs in 3 shards (`--shards N`, ports from `E2E_PORTS=8780-8799`); `--only <section>`,
  `--tags map,tree`, `--changed` and `--list` pick sections. Run it unfiltered once before landing a Pip Climb change.
- Screen sizes: `tests/e2e-smallscreen.js` (phones, 320 x 568 and 390 x 664) and `tests/e2e-ipad.js` (iPad sideways,
  `css/wide.css`: board ratio, on screen, keys with no scroll; phones keep one column). Run both after a layout change.

## Full e2e

Use the gate runner: `node tools/gate.js` (3 groups at a time, about 30 min) and `node tools/gate.js --recheck`
after a fix. See `GATE.md`. The old loop, every `tests/e2e*.js` except the helpers above, one after another:

```sh
for f in tests/e2e*.js; do case $f in *e2e-port.js|*e2e-pq-util.js|*e2e-more.js|*e2e-piprails-?*) continue;; esac
  node "$f" "$KIROCREW_SCRATCH/out/$(basename "$f" .js)" > "$KIROCREW_SCRATCH/out/$(basename "$f" .js).log" 2>&1 \
    && echo "ok   $f" || echo "FAIL $f"; done
```

About 75 minutes (it also skips `e2e-piprails-kite`, which is its own suite). The long ones: e2e-bugpath (6.5 min), e2e-dice (4 min), e2e-piprails (3 min), e2e-seabattle.
A red e2e blocks a release: fix the app, or update the test when the app changed on purpose.

## Bot sims (Pip Climb and others)

```sh
node tools/dice-sim.js 200 0,3,5 S,AS,MO,GT     # one table, a row for each weapon and level
node tools/dice-wsim.js weapons 200 0,3 --jobs 2 > out.jsonl
```

Keep `--jobs` at 2 and 200 codes while tuning on the shared machine; run the full table once before landing.
