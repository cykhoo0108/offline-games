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
| Towns | `towns/<town>.js`, one file a town (walkable rooms with people) | maps, jobs |
| People | `people.js` (names and tag colours of town and scene people) | towns |
| Story text | `scenes/<chapter>.js`, one file a chapter; `text.js` | art |
| Jobs and shops | `jobs.js` | maps |
| Story art | `art/heroes.js` (back views, walking views + faces), `art/places.js` (icons, backgrounds, tile colours, element colours), `art/people.js` (town sprites + faces, town tiles) | data |
| Foe art | `art/foes.js` | data |
| Boss art | `art/bosses/<boss>.js`, one file a boss | data |
| Join (the lead) | `star.js`, `index.js` (the node file list), the page `games/<id>/index.html`, `sw.js` precache lines | data |

New chapter: a new `maps/chN.js`, `dungeons/<name>.js`, `scenes/chN.js`, `bosses/<boss>.js`, `art/bosses/<boss>.js`,
and a `towns/<town>.js` when the chapter has a new town. Pip Star Crew keeps each later chapter's one-table files in
a `chN/` folder (`ch2/heroes.js`, `ch2/foes.js`, ...; `art/ch2/`), listed in `chN/files.js`; their ids go in `ids.js`
after a `/* chN */` mark. The lead adds each new file to `index.js` FILES, the page's script tags (same order) and `sw.js`.

## 2. Ids

- Every id lives in **`ids.js` first**. Add it there, then define it in your file. A helper who needs an id
  from another job (a map names a foe group) asks the lead to add it, and uses only ids that are in `ids.js`.
- Ids are lower case letters, digits and `_` (`g_crab2`, `pumpgolem`). Unique inside their table.
  Two files defining the same id is an error ("foes 'x' is already in foes.js").
- Ids are never shown to players; `name` is.
- The tables: `heroes techs combos status foes groups bosses items gear maps dungeons scenes jobs shops towns people`.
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

Art files add to `root.RPGStarArt = { hero, face, foe, place, placeFill, bg, tiles, tileSets, npc, elColors }` and build with
`root.RPGArt` (`art/kit.js`: `sh`, `circ`, `rect`, `tube`, `line`, `wrap`, `backBody`, `backHead`, `frontBody`, `frontHead`,
`sideBody`, `sideHead`, `faceLeft`, `face`, `badge`). Walking: `walk[heroId](dir)` (dir `up` = the back view, `down` front, `left` / `right`
side views, same viewBox as the back view); a hero with no walk art walks with the back view. Route maps: `mapBg[look](W, H, y)` and
`mapDeco[kind]()` (a prop drawn round 0,0, about 30 px).
Every art function returns an SVG string. Light mode only. No outside images.

### Shapes, by table

| Table | Shape |
|---|---|
| heroes | `{ name, role, color, base: {hp, atk, def, aim, dodge, will, en}, grow: {...per level}, learn: [[lv, techId]], gear: {weapon, armor, charm}, join (level a later hero joins at), guest (true: fixed gear, no EXP, no combo) }` |
| start | `{ chapter, map, party: [heroId], level, gold, items: {itemId: n}, scene }` |
| techs | `{ name, kind: 'tech'|'skill', el, cost (EN) or uses (per rest), power | heal | buff ('half' or 'cover': the user takes the hits meant for that hero) + rounds | cure, hits, mult, status + base (land %), sure, target: 'foe'|'foes' (every foe, skills)|'hero', base (tier: the tech it counts as), text, info (Gear card line, else text), look, hit (a set hit % for a skill's hits, e.g. 70) }` |
| combos | `{ name, parts: [techId], first (optional: the part that must lead), mult, effect: 'freeze', rounds, text }` |
| status | `{ name, rounds, pct, text }` |
| foes | `{ name, lv, hp, atk, def, aim, dodge, will, el: {frost: 1.5}, fast (pin after N heroes), gold, exp (else from lv), drop: [ids], moves: [{ name, power, target: front|lowest|last|all, status, base, wait, look }] }`; boss parts add `part, core, boss, hard (Hit x while not frozen), helper` |
| groups | `{ foes: [foeId], boss: bossId }` |
| bosses | `{ name, lv, big: { name, at, every, warn, pct, pierce, needs: partFoeId or [ids] (any one broken stops it), hint }, spawn: { part, below (%), foe, max }, ground: { part, below (%), parts: [ids], text } (at or under below% the parts fall off), teach: comboId }` |
| items | `{ name, heal, en, cure, revive, price, use (usable in fights), key, text }` |
| gear | `{ name, slot: weapon|armor|charm, grade: c|r|e|l, who: [heroId], hp, atk, def, aim, dodge, will, en, tech, price }` |
| maps | `{ name, leg, start, boss, main: [sceneId], chapter, from (the map before: the next chapter), open (scene on arrival), bg (fight stage: 'fight' + Bg art), end: { title, text }, scenery: { look (mapBg key), deco: [[kind, x, row]] } (placed by hand clear of places and paths), places: { id: { row, x (0..1), kind, name, group, scene, shop, town, chest: {items, gold}, flag, item, job, text, none, dungeon } }, links: [[a, b]] }`; kind `town` with `town` = a walkable town; kind `event` with `scene` |
| dungeons | `{ name, bg (fight stage), rooms: [{ name, start, exit, tiles: [strings], doors: [{at, to, toAt}], foes: [{id, group, route: [[x, y]], sight}], chests: {id: {at, items, gold}}, sw: {at, text}, pad, camp, boss: {at, group, scene, after} }] }` |
| scenes | `{ bg, main, title, actors: { heroId or personId: { at, enter, from, to } }, lines: [{ who (heroId, personId or 'say'), pose, text }], gives: { book, flags, items, gold, join: [hero], guest: [hero], leave: [hero] }, choice: [{ label, note, cost: { hp: pct }, gives: { items, gold, flags, exp, book }, say }] }` |
| jobs | `{ name, client, text, need: { flag } | { won: placeId } | { asks: [{ q, opts: [3], right }] }, reward: { gold, exp, items }, thanks, wait, after, wrong }` |
| shops | `{ name, stock: [ids] }` |
| towns | `{ name, look (tile set key), rooms: [{ name, look (the room's own tile set, e.g. 'inside'), start, exit, tiles, doors, npcs: { id: { at, who (personId), lines: [text], does: shop|rest|jobs, shop, job } } }] }` |
| people | `{ name, color }` |

Tiles: `#` wall, `.` floor, `D` door, `E` exit, `G` gate (opens with the room's switch), `X` cracked wall.
Any other letter is solid; towns draw `H` (house, a roof on its top row), `w` (well), `s` (shelf), `b` (bed), `c` (table), `p` (pipes),
`f` (fence). A `D` under an `H` is a house door; a `D` on the room's edge is a gate with an arrow out.

## 3b. Towns, people, events, the fight log (ch1 v2)

**Walkable towns.** A map place `{ kind: 'town', town: 'ember' }` opens the town's first room (the only one with the `E` exit);
more rooms join it by doors, both ways, arriving next to the door back (a house you walk into, a gate to another side of town).
Each room is a walkable room (the dungeon view,
with `ui.art.tileSets[town.look]`). People stand on solid tiles; walk up and press A (or tap them) to talk. The
talk panel shows the person's face (`art.face[id]`), name tag (`people[id].color`) and one line at a time.
After the last line: `does: 'shop'` opens the shop, `'rest'` rests the party, `'jobs'` opens the Job Board list;
`job: id` makes the person the job's client (talk = take it; talk again = `wait` line; when met = turn in;
after = `after` line). The green `E` tile goes back to the route map. Teach the basics with plain `lines`.
Art: `art.npc[personId]()` (front view, viewBox `0 0 40 48`), `art.face[personId](pose)` (viewBox `0 0 96 120`).

**Riddle jobs.** `need: { asks: [{ q, opts: [a, b, c], right }] }`. The client asks in order; a wrong pick says
`wrong` and starts over (no cost). All right = the job pays at once. Put every answer in some town talk.

**Route-map events.** `{ kind: 'event', scene }`: a layered scene (background, faces slide in, bubbles pop).
No dead-end costs: every event gives something set by hand (`gives`) or ends with a fixed `choice`.
A choice with a `cost` must give something; one choice must cost nothing. A free choice that gives nothing
("walk round") leaves the event to play again; any other choice plays it once. `gives.flags` can meet a job
(`need: { flag }`); the map shows a job pin on a place with `job` while that job is taken.
`trap` places are gone (the check refuses them).

**The fight log and looks.** The log line for every fight event comes from `RPG.logLine` (engine/words.js), e.g.
`Sand Crab A uses Pinch on Kip: 12 damage.` (two foes of one kind get A / B). It stays under the fight (last 3
lines; tap for the whole fight). HP bars drain to each event's `hp` and change colour by % left (green > 50,
yellow > 25, orange > 10, red). Animations by `RPG.actLook`: Hits slash, multi-hit skills shoot, one-hit skills
bonk, techs cast + orb + burst, heals spark, Ward-like buffs ring, combos burst, a boss big move bands the stage.
A tech or foe move may set `look` (`slash bite shot bonk beam burst heal shield combo`). Element colours come
from `art.elColors` (`{ frost: '#4fe3ec' }`). Anything hit shakes; a crit shakes more; a miss shows "Miss".

**The Gear page** has three tabs a hero: Gear (stats, slots, bag), Skills (Hit, Guard and the `kind: 'skill'` moves) and Techs
(the EN techs); tapping a move shows `RPG.techInfo`: cost or uses,
target, power / heal / effect, element, status chance, can it miss, and the combo it is part of (hidden until found).

## 3c. Chapters and the party (ch2)

- A chapter ends with its boss place's dungeon boss. The end screen shows the map's `end` words and, when a map
  names this one as `from`, a button to the next chapter (also on the route map). `RPG.nextChapter` moves the save
  to that map's start and plays its `open` scene; gold, items, bag, Combo Book, flags, jobs and levels stay.
- `gives.join` adds a hero at max(`join`, party average - 1); `gives.guest` adds a guest at `join`; `gives.leave`
  takes a hero out (their gear goes to the bag) or sends a guest home.

## 4. Rules the check enforces

- Every id in a file is in `ids.js`, and every id in `ids.js` is defined somewhere; nothing defined twice.
- Every reference resolves (groups -> foes, drops -> items or gear, places -> scenes / groups / shops / jobs,
  dungeon chests and bosses, boss parts, combo parts, start).
- Route maps (DESIGN 7.1): every path from start to boss passes the `main` scenes in order; no more than 3 fights
  in a row; a chest and a camp or town on the map; no traps (events instead).
- Towns: every person's `who`, `shop`, `job` resolves; `does` is shop / rest / jobs; no foes; every person and the
  exit can be reached. Events: a costly choice gives something; one choice is free. Riddle answers are valid.
- Dungeons: every chest, door and the boss can be reached (switches pressed, cracked walls open); foes walk on floor.
- Story words (in `tests/logic-rpg-star.test.js`): under 12 words a bubble, kid-safe, no names from the source series.
- Engine, ui, art kit and css name nothing from any scenario (`tests/logic-rpg.test.js`).

## 5. Merging the helpers' work

1. Each helper works on their own branch and touches only their files (section 1).
2. The lead merges them, adds any new file to `index.js`, the page tags and `sw.js`, then runs
   `node tools/rpg-check.js star`, `node --test tests/logic-rpg.test.js tests/logic-rpg-star.test.js`,
   `node tests/logic-rpg-town.test.js` (via `node --test`), `node tools/rpg-star-sim.js 200` and `node tests/e2e-rpg-star.js`.
