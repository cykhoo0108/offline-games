# The release gate

The full check before each ship: the logic suite, the smoke e2e and every e2e browser group.
`tools/gate.js` runs it. Dev-only, not shipped.

Set up Playwright first, as `tests/TESTING.md` says:

```sh
export NODE_PATH=<dir with node_modules/playwright>
export E2E_CHROME=<chromium or chrome-headless-shell>   # optional
```

## Full gate (about 30 min)

```sh
node tools/gate.js
```

- Runs 3 browser groups at a time (`--jobs N` to change it; keep 3 or less on the shared build machine).
- The logic suite (`tests/*.test.js`, 2 files at a time) runs beside them. It starts no browser.
- A group is one `tests/e2e*.js` file that no other e2e file requires. Parts and helpers
  (`e2e-port`, `e2e-pq-util`, `e2e-more`, the `e2e-piprails-*` parts) run inside their group.
  `e2e-dice` runs as 3 groups (`e2e-dice#1..3`, its own 3 shards: `--shards 3 --part K`).
- Each slot has its own `TMPDIR` (so its own browser profiles) and its own ports (`E2E_PORTS`, `E2E_PORT`).
  After each group the runner kills its process group and any browser left on that slot's profile.
- A failed group is rerun once, alone, at the end (`--retries N`). Failed then green = **flaky**: the gate still
  passes but names it. Failed twice = **FAIL**. Logic does the same with only its failed files.
- A group that runs past 20 min is killed and fails (`--timeout-min M`).
- Longest groups start first. Times come from the last run, else `tests/gate-times.json`
  (refresh it with `node tools/gate.js --save-times` after a full run).

Output: one line a group, then the verdict.

```
ok   e2e-sudoku                   21s  ALL PASSED
FAIL e2e-target                    7s  FAIL planted check
...
gate: FAIL (full, 28m40s) -> tests/out/gate-last.json
```

Exit code 0 on PASS (and on PARTIAL, see `--only`). Logs: `$KIROCREW_SCRATCH/gate-out/<group>.log` (`--out <dir>`).

## Recheck after a fix (10-20 min)

```sh
node tools/gate.js --recheck              # diff from the last run's commit
node tools/gate.js --since <ref>          # or from a commit you name
```

Runs the logic suite, the smoke e2e, every group that did not pass last time, and the groups for what changed
(committed, uncommitted and new files):

| Changed | Runs |
|---|---|
| `games/<id>/...` | groups that name `games/<id>/`, plus `e2e-pages`, `e2e-smallscreen`, `e2e-ipad` |
| `tests/e2e-x.js` | that group; a helper: every group that requires it |
| other `tests/`, `tools/` | groups whose code names the file (logic always runs) |
| `js/changelog*.js` | `e2e-whatsnew` |
| `js/menu/posters.js`, `img/posters/` | `e2e-menu` |
| `sw.js` version line or precache paths only (`tests/logic-gate.test.js`), `sw-files.json` | `e2e-games`, `e2e-sw-delta`, `e2e-update` |
| `*.md` outside `games/` | nothing more |
| anything else (`css/`, other `js/`, `sw.js` code, Home, menu, pages) | **the full gate** |

`node tools/gate.js --recheck --list` prints the plan and why each group is in it, and runs nothing.
## Before you land

The last run in `tests/out/gate-last.json` must say `"verdict": "PASS"` with `"mode": "full"` or `"recheck"`,
on the commit you land, and the recheck chain must start from a full run.
A `--only` run never says PASS: it writes `PARTIAL` (or `FAIL`), since it skips logic and most groups.

## The results file

`tests/out/gate-last.json` (git-ignored) keeps the last run: commit, verdict, and each group's status
(`pass`, `flaky`, `fail`), time, exit code, last line and first FAIL lines. A recheck reads it to know what failed
and where to diff from, and merges its own results into it.

## Other flags

- `--only a,b` runs just those groups (no logic), e.g. `--only e2e-dice` for its 3 shards. Verdict `PARTIAL`.
- `--results <file>` reads and writes another results file.

`node tools/release-check.js` (logic + smoke) still works on its own as the quick check.

`node tools/gate-pick.js` picks GAME, ENTRIES or FULL from the diff against main (tests/TESTING.md).
