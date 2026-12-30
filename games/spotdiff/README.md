# Spot the Difference

Two drawn pictures that are almost the same. Tap each thing that changed. 16 themes in 7 looks; a puzzle
is one theme in one look with 8 pictures (112 puzzles); codes open any of 9999 pictures; a Daily, Hint, stars.

Folder `games/spotdiff/`, menu group **Picture puzzles**. Back to the [main README](../../README.md).

Name check (Dec 2026): "Spot the Difference" is the plain name of the puzzle kind; many apps use it as a
plain phrase, and no one brand owns it. "Spot It" (a card game brand) is not used.

## How to play and rules

- The first picture is on top (left from 720 px wide), the changed one below (right). Tap a difference in
  **either** picture: it gets a green circle in both.
- Kinds of change: **gone**, **moved** (along its row; tap the old or the new spot, it counts once),
  **new colour** (Halftone: a tone two steps away), **new size**, **flipped**.
- A tap where nothing changed adds **5 s** and shows a red mark. A second tap within 250 ms costs nothing
  more. A tap on a difference already found costs nothing.
- **Hint** draws a big dashed ring round a part of the picture that holds the first difference not found
  yet (both pictures, 3 s) and adds **20 s**.
- **Par**: 20 s a difference (Ink Sketch, Flat, Outlined Cartoon, Bold Pop, Flat with Black), 22 s (Line
  Interior), 25 s (Halftone Line). Stars from the time with penalties: par
  or less 3, up to twice par 2, else 1.
- **Pause** (button, P, or leaving the page) stops the clock and hides the pictures. A picture in progress
  is saved and reopens paused.

## Themes and styles

| Style | Themes | Differences | Smallest object that changes | Resize |
|---|---|---|---|---|
| Ink Sketch (colour) | Kitchen, Park, Garden, Playroom, Bedroom, Classroom, Farm, Space Station | 5-7 | 650 sq units | x1.42 or x0.6 |
| Halftone Line (one ink, dots; a bit harder) | Beach, Market, Harbour, Café, Train Station, Campsite, Snowy Street, Aquarium | 5-6 | 560 sq units | x1.3 or x0.68 |

Units: the picture is 400 x 300. The theme list (Pictures) shows each theme with its style and the next
picture number. The 8 themes of v1.280.0 come after the first 8 in each style; each has its own backdrop and
14-17 kinds of thing (codes `bedroom`, `classroom`, `farm`, `space`, `train`, `campsite`, `snow`,
`aquarium`). The top row uses a short name for the long ones (Space, Station, Snowy).

## Looks and puzzles (v1.289.0)

Any theme can be drawn in any of 7 looks: its own (Ink Sketch or Halftone Line, pictures as before) or
another. `makeLevel(theme, seed, look)`; a look not the theme's own adds that look's salt and uses its rules.

| Look | Id | Line | Fill | Diffs | Par/diff |
|---|---|---|---|---|---|
| Flat | `fl` | none; navy hairline on light shapes | bright flat, white shine | 5-7 | 20 s |
| Outlined Cartoon | `oc` | near-black 2.3 px | flat, small shade band, shine | 5-7 | 20 s |
| Bold Pop | `bp` | navy 2.4 px + navy extrusion down-right | loud flat, navy hatch | 5-7 | 20 s |
| Line Interior | `li` | indigo 1.3 px; lilac backdrop lines | mostly white + accents | 5-6 | 22 s |
| Flat with Black | `fb` | none; black line on light shapes | mid tones, black masses, ground shadow | 5-7 | 20 s |

- Data in `spotdiff-looks.js` (colours per look, 6 object colours each); the kit in `spotdiff-lookkit.js`
  (clean SVG, no Rough.js, colours written in, so these pictures stay light in dark mode); each look's
  line and fill rules in `looks/<id>.js`. An Ink Sketch theme in Halftone (or the other way) uses the old kits.
- Fair changes: a new colour must be at least ΔE 30 (CIE76) from the old one in that look, else that thing
  is not recoloured. Kinds that look almost the same flipped in a clean look (under 8% of their box changes)
  are never flipped there (`NO_FLIP`). Every puzzle picture passes `tests/e2e-spotdiff-looks.js --all`:
  each difference changes at least 6% of its box and nothing outside the circles changes (20 px spill).
- Codes: `park-0123` (own look), `park-0123-fl` (another look; `ink`/`ht` too).
- **Puzzles**: one theme in one look, id `park-fl`, 8 fixed seeds in `spotdiff-puzzles.js` (written by
  `tools/spotdiff-puzzles.js`; pictures that failed the pixel test are in `tools/spotdiff-skip.json`). A
  theme in its own look keeps seeds 1-8 (Classroom skips two), so old progress maps on;
  other looks: seeds that pass, easier first. A picture is cleared when its code is in `best`; in the own
  look also when its seed is below the old `next[theme]`. All 8 cleared: done.
- Pictures list (`spotdiff-list.js`): look chips (one row, scrolls sideways at 320), the current puzzle's 8
  numbered cells with stars (tap to play one), then the look's 16 puzzles (own-look themes first) with n/8
  and a done tick. Next after a clear: the first picture not cleared, then the next puzzle in that look.
  Each card shows a strip of its theme (`spotdiff-cardbg.js`): the backdrop and two of its own things in a
  light new look (Flat for the Ink Sketch and Halftone tabs), light in dark mode too; the words sit on a
  white .88 band in dark ink (contrast 4.5:1 or more on any art).
- Daily: before 2027-01-01 as before; from then the same theme and seed plus a look from all 7.
- shortcut: new-look best times are recorded under their ids (`fl`, ...) but Stats lists only Ink Sketch,
  Halftone Line and Daily, and the menu's Continue shows a look code raw (`park-0012-fl`); both live in shared
  files (`js/stats.js`, `js/menu.js`), so they change in the next shared batch.

Style ideas (not code or images) for the 5 new looks came from the `illustration-flat`,
`illustration-outlined-cartoon`, `illustration-bold-pop`, `illustration-line-interior` and
`illustration-flat-with-black` skills in MengTo/Skills (MIT).

## How a picture is made (`spotdiff.js`, no DOM)

`SpotDiff.makeLevel(theme, seed)`, seed 1-9999. The idea and code came from the approved samples
(`offline-apps-design/find-diff/`).

1. `mulberry32` from the seed, the try number and the theme's salt.
2. Each theme is rows (zones) with the kinds that may stand there and how many. Objects get a kind, an x,
   a size (0.92-1.08), a colour or tone, a flip and their own drawing seed; one is kept only when its box
   clears all others by 5 units. At most 2 of a kind.
3. Pick the differences (at least 4 kinds): only big enough objects; no two circles overlap; nothing
   leaves the picture; a move goes far enough that the old and new spots do not touch; hung things
   (Market lanterns) are never resized.
4. If a rule fails, try again (up to 60 tries). All 9999 seeds of all 16 themes pass (0-0.9 retries on
   average). The second picture is the first list with the changes applied.

Codes are `theme-NNNN` (for example `park-0123`; `?p=park-0123` opens one). A theme plays its pictures
in order; any code opens through the Pictures box. The Daily: FNV of the date picks the theme and seed.
Days before 2027-01-01 pick from the first 8 themes as they always did; from then on from all 16.
Adding a theme must not move old codes: the logic test pins old levels and drawings (hashes from v1.278.0).

## Drawing (`spotdiff-art.js`, `art/<theme>.js`)

Rough.js (the one copy in `js/vendor/rough.min.js`) turns small shape lists into SVG paths. Each object
kind is one draw function in a local box; each theme one backdrop function. **Ink Sketch**: loose double
outlines, fills that slip past the line, hatched shadows, googly eyes. **Halftone Line**: one ink, tones
are dot patterns (`#sd-htl`, `#sd-htm` in `index.html`), thin outlines with one small gap, a soft wobble
filter. Colours are CSS variables, so light and dark themes both work. The first 8 themes draw in
`spotdiff-art.js`; each newer theme has its own file in `art/` that adds its kinds to `D` and its backdrop
to `BG`, with the shape helpers from `SpotDiffArt.P` (Space Station adds the colour `night`). The SVG is built in the page in
about 20 ms (60-140 KB for both pictures); nothing is downloaded per picture.

Style ideas (not code or images) came from the `illustration-ink-sketch` and `illustration-halftone-line`
skills in MengTo/Skills (MIT).

## Save and Stats

- `og.spotdiff.v1`: `{ v: 1, best: { code: stars }, next: { theme: seed }, days: { date: stars },
  cur: null | { code, day, found: [diff index], t: ms (penalties in), wrong, hints }, at, tab, paused }`.
  `at` is the current puzzle (`park-fl`; an old save's theme name opens its own-look puzzle), `tab` the look
  chip shown. `next` is only moved by own-look pictures and only read for old progress.
  `SpotDiff.readSave` mends bad parts.
- Stats `spotdiff`: pictures cleared, day streaks, best time for Ink Sketch, Halftone Line and the Daily,
  totals of differences found, wrong taps, hints and Daily clears, and stars.

## Tests

- `tests/logic-spotdiff.test.js`: old codes and old Dailies pinned; new themes: every difference findable
  (200 seeds each: big enough, not behind another thing, inside, covered by its circle); 500 seeds a theme (5-7 / 5-6 differences, 4 kinds, no overlap, inside,
  only the changed objects differ), same seed same level, codes, taps, stars, Daily over a year, save and
  load, every kind and theme draws, menu, Stats, precache, size, no outside addresses.
- `tests/e2e-spotdiff.js`: the whole game in a browser (see its header); each new theme is won at 320, 360
  and 390 px, light and dark; the puzzle list, a Flat picture won from the cells, a code with a look, an
  old v1.282 save and a broken save.
- `tests/logic-spotdiff-looks.test.js`: 7 looks, colours far apart, every theme x look makes fair levels
  (60 seeds: every change kind, new colours ΔE 30, no near-symmetric flips), look codes, every new look
  draws every theme and each difference changes its drawing, 112 puzzles of 8, themed cards and their contrast, progress, old saves, Daily look.
- `tests/e2e-spotdiff-looks.js [--all]`: the pixel check of puzzle pictures (1, 4, 8 of each; `--all`: all 896).

Reduced motion: circles appear without drawing in, the hint does not pulse.
