# Scenario kit: how to build an RPG scenario with several helpers at once

A scenario (like Pip Star Crew, `scenario/star/`) is **data + art + one small join file**. The engine
(`engine/`), the screens (`ui/`), the art kit (`art/kit.js`) and the styles (`css/`) never name a hero, foe,
place, item or combo. So helpers can each own one job's files and never edit the same file.

Check your work any time: `node tools/rpg-check.js star` (or your scenario's folder name). It fails on a missing
or unknown id, a bad reference, a broken map rule, or a chest or door that cannot be reached.

## 1. Who owns which file

| Job | Owns (only these) | Never edits |
|---|---|---|
| Ids (the lead) | `ids.js` | anything else |
| Heroes | `heroes.js` | other data |
| Skills (techs, combos, status, EXP numbers) | `skills.js` | other data |
| Items and gear | `items.js` | other data |
| Foes | `foes.js` | bosses |
| Bosses | `bosses/<boss>.js`, one file a boss | foes.js |
| Route maps | `maps/<chapter>.js`, one file a chapter | dungeons, scenes |
| Dungeons | `dungeons/<dungeon>.js`, one file a dungeon | maps |
| Story text | `scenes/<chapter>.js`, one file a chapter; `text.js` | art |
| Jobs and shops | `jobs.js` | maps |
| Story art | `art/heroes.js` (back views + faces), `art/places.js` (icons, backgrounds, tile colours) | data |
| Foe art | `art/foes.js` | data |
| Boss art | `art/bosses/<boss>.js`, one file a boss | data |
| Join (the lead) | `star.js`, `index.js` (the node file list), the page `games/<id>/index.html`, `sw.js` precache lines | data |

New chapter: a new `maps/chN.js`, `dungeons/<name>.js`, `scenes/chN.js`, `bosses/<boss>.js`, `art/bosses/<boss>.js`.
The lead adds each new file to `index.js` FILES, the page's script tags (same order) and `sw.js`.

## 2. Ids

- Every id lives in **`ids.js` first**. Add it there, then define it in your file. A helper who needs an id
  from another job (a map names a foe group) asks the lead to add it, and uses only ids that are in `ids.js`.
- Ids are lower case letters, digits and `_` (`g_crab2`, `pumpgolem`). Unique inside their table.
  Two files defining the same id is an error ("foes 'x' is already in foes.js").
- Ids are never shown to players; `name` is.
- The tables: `heroes techs combos status foes groups bosses items gear maps dungeons scenes jobs shops`.
  Single values (one file sets each): `start` (heroes.js), `exp`, `rules` (skills.js), `text` (text.js).
- Status ids the engine knows: `daze`, `burn`, `frozen` (their names and numbers come from `skills.js`).

## 3. File format

Every data file is one IIFE that pushes `{ file, <table>: { id: {...} } }`:

```js
(function (root) {
  'use strict';
  var T = { file: 'foes.js', foes: { /* id: {...} */ }, groups: { /* id: {...} */ } };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
```

Art files add to `root.RPGStarArt = { hero, face, foe, place, placeFill, bg, tiles }` and build with
`root.RPGArt` (`art/kit.js`: `sh`, `circ`, `rect`, `tube`, `line`, `wrap`, `backBody`, `backHead`, `face`, `badge`).
Every art function returns an SVG string. Light mode only. No outside images.

### Shapes, by table

| Table | Shape |
|---|---|
| heroes | `{ name, role, color, base: {hp, atk, def, aim, dodge, will, en}, grow: {...per level}, learn: [[lv, techId]], gear: {weapon, armor, charm} }` |
| start | `{ chapter, map, party: [heroId], level, gold, items: {itemId: n}, scene }` |
| techs | `{ name, kind: 'tech'|'skill', el, cost (EN) or uses (per rest), power | heal | buff ('half') + rounds | cure, hits, mult, status + base (land %), sure, target: 'foe'|'hero', base (tier: the tech it counts as), text }` |
| combos | `{ name, parts: [techId], first (optional: the part that must lead), mult, effect: 'freeze', rounds, text }` |
| status | `{ name, rounds, pct, text }` |
| foes | `{ name, lv, hp, atk, def, aim, dodge, will, el: {frost: 1.5}, fast (pin after N heroes), gold, exp (else from lv), drop: [ids], moves: [{ name, power, target: front|lowest|last|all, status, base, wait }] }`; boss parts add `part, core, boss, hard (Hit x while not frozen), helper` |
| groups | `{ foes: [foeId], boss: bossId }` |
| bosses | `{ name, lv, big: { name, at, every, warn, pct, pierce, needs: partFoeId, hint }, spawn: { part, below (%), foe, max }, teach: comboId }` |
| items | `{ name, heal, en, cure, revive, price, use (usable in fights), key, text }` |
| gear | `{ name, slot: weapon|armor|charm, grade: c|r|e|l, who: [heroId], hp, atk, def, aim, dodge, will, en, tech, price }` |
| maps | `{ name, leg, start, boss, main: [sceneId], places: { id: { row, x (0..1), kind, name, group, scene, shop, chest: {items, gold}, trap: {hp}, flag, item, job, text, none, dungeon } }, links: [[a, b]] }` |
| dungeons | `{ name, rooms: [{ name, start, exit, tiles: [strings], doors: [{at, to, toAt}], foes: [{id, group, route: [[x, y]], sight}], chests: {id: {at, items, gold}}, sw: {at, text}, pad, camp, boss: {at, group, scene, after} }] }` |
| scenes | `{ bg, main, title, actors: { heroId: { at, enter, from, to } }, lines: [{ who (heroId or 'say'), pose, text }], gives: { book, flags, items, gold } }` |
| jobs | `{ name, client, text, need: { flag } | { won: placeId }, reward: { gold, exp, items }, thanks }` |
| shops | `{ name, stock: [ids] }` |

Tiles: `#` wall, `.` floor, `D` door, `E` exit, `G` gate (opens with the room's switch), `X` cracked wall.

## 4. Rules the check enforces

- Every id in a file is in `ids.js`, and every id in `ids.js` is defined somewhere; nothing defined twice.
- Every reference resolves (groups -> foes, drops -> items or gear, places -> scenes / groups / shops / jobs,
  dungeon chests and bosses, boss parts, combo parts, start).
- Route maps (DESIGN 7.1): every path from start to boss passes the `main` scenes in order; no more than 3 fights
  in a row; a chest and a camp or town on the map; a trap's next place is a chest or camp.
- Dungeons: every chest, door and the boss can be reached (switches pressed, cracked walls open); foes walk on floor.
- Story words (in `tests/logic-rpg-star.test.js`): under 12 words a bubble, kid-safe, no names from the source series.
- Engine, ui, art kit and css name nothing from any scenario (`tests/logic-rpg.test.js`).

## 5. Merging the helpers' work

1. Each helper works on their own branch and touches only their files (section 1).
2. The lead merges them, adds any new file to `index.js`, the page tags and `sw.js`, then runs
   `node tools/rpg-check.js star`, `node --test tests/logic-rpg.test.js tests/logic-rpg-star.test.js`,
   `node tools/rpg-star-sim.js 200` and `node tests/e2e-rpg-star.js`.
