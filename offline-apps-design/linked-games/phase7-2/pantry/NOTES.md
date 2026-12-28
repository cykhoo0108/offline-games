# Phase 7.2 part `pantry`: Bug Path "Pantry Raid"

## What the player gets

A special stage after The Roof: one pantry map whose waves never end and keep getting harder. Your Tower tree counts.
The only prize is your best wave, kept in its own record. No Crumbs, no stars, no Swarm marks, no stage opens from it.

- Entry: a **Pantry Raid** card at the end of the Worlds carousel, right after The Roof (its dot is `∞`).
- Locked: a dashed card with a lock, "Roof stages won 2/5" and the line from `OGModeGate`
  ("Win all 5 stages of The Roof to open it. 2 of 5."). A tap shakes it and says the line; nothing starts.
- Open: the card shows "Best wave N · R runs". A tap opens the loadout (Kitchen rules: Tack and Pepper always come),
  then Start plays the pantry. The HUD shows "Wave 7" (no "of"). The end panel says "You held N waves", Best, Runs.
  "New run" gives fresh waves (a new seed).

Example turn: wave 9 ends with 14 lives left. The board shows "Wave 10" and its bug list: Pill Bugs, Weevils, Hoppers and
the Stag Beetle. You sell a Pin by the gate, put a Tack Mat on the split tile by the second bend, and press Start. Wave 10
gets 3 bugs to your store, and you have 11 lives. In wave 14 the Leaders take your last 11 lives. The panel says: You held
13 waves. New best! wave 13. Runs 4.

## Picks (one line each)

- **Map 31, a Kitchen pantry** (`world: 3` on the map). A pantry belongs in the kitchen. Players already know the
  Kitchen rules (split tiles, high shelves, the stove ring). It is in no world's stages and not in `MAP_IDS`, so no star,
  Crumb, Swarm or stage-unlock rule can see it.
- **One long road** with 4 bends (`[-1,1] → … → [3,13]`), 6 split tiles, 3 shelves and 2 ring squares. Endless waves
  need a road long enough for a late tower line.
- **Wave maker in `logic/pantry.js`, pure**: wave w is a function of (run seed, w) only, so Restart and the sims
  replay exactly. It uses 2 groups, then 3 from wave 6 and 4 from wave 14. A new bug kind arrives in its listed wave.
  Each group's size comes from a health budget of 36 + 9w. A boss comes every 5 waves (8 bosses in turn) with an
  escort, and a trouble bug group (Stink, Click, Termite, Bombardier) every 3 waves from wave 6.
- **So every run ends**: health grows 5% a wave as on every stage, and from wave 10 it also grows x1.06 a wave.
  Elites and Leaders rise too: 1/20 from wave 8, then [2,1] from 14, [3,2] from 22 and [4,3] from 30.
- **No Continue and no Restart wave**: a best-wave score should not be retried wave by wave. A run you leave (Home, or
  another stage) ends there and counts.
- **No Stats game** (like a Challenge). The record lives only in `og.bugpath.pantry.v1`.
- **Loadout and tree as normal; no Swarm marks.**

## Save keys

- `og.bugpath.pantry.v1` = `{ v: 1, best, runs }`. `best` is the most waves held in one run. `runs` counts runs that
  reached wave 1. `og.bugpath.v2` is never written for map 31: no `best[31]`, no `run`, no Crumbs.
- The lock reads `bugpath.map.pantry` through `OGModeGate.state` (own route `bpWorld: 6`: stages 26-30 won).

## Engine changes (small, all keyed on `s.endless`, stages unchanged)

- `logic/core.js` `worldOf`: a map with `world` belongs to that world. It also requires `data/pantry.js` in Node.
- `logic/game.js` `newGame`: an endless map gets `waves = Infinity`, `endSeed`, `endW`. `kitAid` reads at most 30 waves.
- `logic/step.js` `wavesOf`: an endless run reads its own grown list.
- `logic/waves.js` `queueOf`: x `pantryHp(w)` health and `pantryTiers(w)` on an endless run.
- `tools/bugpath-sim.js`: `CASUAL=1` (off by default): the bot picks a square from its 6 best (not 3), acts every 3 s
  (not 1 s), and drops 1 upgrade in 5. Each run also passes its seed to `newGame`, which stages ignore.

## Sim (casual bot, `node tools/bugpath-pantry-sim.js 200 <tree>`, seeds 1-200, --jobs 1)

Waves held per run (a run's own seed = its own waves):

| tree | median | p10 | p90 | min | max | avg | play min | runs that hit the 5000 s cap |
|---|---|---|---|---|---|---|---|---|
| empty | 14 | 9 | 15 | 8 | 24 | 13.2 | 9.2 | 0 |
| full (rows 1-3, Common 1-4) | 24 | 17 | 29 | 14 | 29 | 24.1 | 16.5 | 0 |
| max (every row: the full tree) | 29 | 27 | 29 | 14 | 34 | 28.5 | 19.2 | 0 |

The targets were an empty tree at about wave 10-15 and a full tree at about 20-30. Every run ends. As a check that the
casual bot plays worse than the smart one, at 40 runs with the full tree: Pantry (stage 14) smart 40% / casual 20%,
Gutter Run smart 77.5% / casual 40%.

## Files

New: `games/bugpath/data/pantry.js`, `games/bugpath/logic/pantry.js`, `games/bugpath/ui/pantry.js`,
`games/bugpath/css/pantry.css`, `tests/logic-bugpath-pantry.test.js`, `tests/e2e-bugpath-pantry.js`,
`tools/bugpath-pantry-sim.js`, and this folder (mocks and `after-*.png`).

## UI hooks (ui/pantry.js; small edits elsewhere)

- The card is a `section.ptw` (not `.world`, and its art is `.ptart`, not `.wart`), so the existing world counts and
  tests still see 6 worlds. `ui/home.js` adds the card and its dot, skips it when binding world cards, and exposes
  `UI.tapStage` and `UI.homeToast`. It also reads `.ptw` in `dotsNow`.
- `ui/main.js` (begin, abandon, restart, waveDone, waveOk, Home), `ui/state.js` (no saved run),
  `ui/screens-mode.js` (pause line, end panel), `ui/screens-hud.js` (wave text), `ui/screens-kit.js` (no marks).

## Tests

- `tests/logic-bugpath-pantry.test.js`: 6 pass, 0 fail.
- `tests/e2e-bugpath-pantry.js`: 48 pass, 0 fail, at 390x844 and 320x568.
- All other `tests/logic-bugpath*.test.js` suites pass, and so do `e2e-bugpath`, `-bg`, `-house`, `-progress` and `-taps`.
- `e2e-bugpath-update` fails 1 check (offline `ERR_FAILED`), and `logic-structure` fails its precache check. Both are
  the 4 new files that are not yet in the `sw.js` precache, which the integrator adds.

## Left

- The new-bug cards still use their usual words ("Moths fly: on the Desk only Pins and Lamps hit them").
- There is no Stats game for a Pantry run. Add one later under level `pantry` if wanted.
