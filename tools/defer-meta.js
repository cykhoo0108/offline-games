// Script tags of every page (critic 2026-12-29, CTO points 4 and 5 and Security). Every page has a strict
// Content-Security-Policy meta tag, which stops Chrome's preload scanner: plain tags would then load one by one. So
// every <script> at the end of <body> is `defer`: each is fetched as soon as the parser meets it (in parallel), the page
// is parsed and can paint first, and they run in the block's order before DOMContentLoaded.
// Game first: on a game page (and Home) the shared meta files (Linked games, Collection, Passport toasts, looks art,
// mail) move to the end of the block, so the game's own files run and draw the board before them. A win (Stats.record)
// made before they have run pays the Passport at DOMContentLoaded (js/stats.js).
//   node tools/defer-meta.js          rewrites the pages
//   node tools/defer-meta.js --check  lists the pages that differ, exit 1 (tests/logic-pages.test.js checks the same)
// A meta file stays in its place on a page whose own code needs it while it starts: NEEDS below names the globals each
// game reads at start. Their files, and the files those need, stay. Add a game here when its start code reads one of
// these globals (look for `window.OG...` outside a function, or in code its start runs).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const L = ['link-data', 'link', 'link-week', 'link-town', 'collect-data', 'collect-looks', 'link-collect', 'link-fest'];   // OGLink, one unit
// meta file -> the meta files it needs (call time included). Files not listed here are never deferred.
const META = {
  mail: [], 'mode-gate': L, 'link-hint': L, 'link-late': L, 'link-ui': L, 'early-buy': L,
  'link-toast': L.concat(['link-late', 'link-ui', 'collect-art']), 'town-art': [], 'town-pop-art': ['town-art'], 'mastery-art': L,
  'collect-art': ['mastery-art', 'town-art'], 'collect-art6': ['collect-art', 'town-art'], 'collect-art7': ['collect-art'],
  'collect-art71': ['collect-art'], 'collect-art72': ['collect-art'], 'collect-art8': ['collect-art'], 'collect-art9': ['collect-art'],
  'look-row': L.concat(['collect-art']), 'looks-auto': ['look-row'], 'pip-seat': L.concat(['town-art']),
};
L.forEach((f) => { META[f] = L.concat(['mail']); });   // js/link.js reads OGMail (at call time): mail stays with it
const GLOBAL = {
  OGLink: 'link', OGMail: 'mail', OGModeGate: 'mode-gate', OGLinkHint: 'link-hint', OGLinkLate: 'link-late', OGEarly: 'early-buy',
  OGLookRow: 'look-row', OGPipSeat: 'pip-seat', OGCollectArt: 'collect-art', OGMasteryArt: 'mastery-art',
};
// game -> globals its start code reads. The rest of each page's meta is deferred.
const NEEDS = {
  xiangqi: ['OGLookRow', 'OGPipSeat'], chess: ['OGLookRow', 'OGModeGate', 'OGPipSeat'], gomoku: ['OGLookRow', 'OGPipSeat'],
  mancala: ['OGLookRow', 'OGPipSeat'], animalchess: ['OGLookRow', 'OGPipSeat'], pipflip: ['OGPipSeat'],
  bugpath: ['OGLink', 'OGModeGate', 'OGEarly', 'OGMail'], pipswap: ['OGLink', 'OGModeGate', 'OGEarly', 'OGMail'],
  pipparade: ['OGEarly', 'OGMail'], pipfarm: ['OGLink', 'OGMail'], porch: ['OGLink'], piprails: ['OGLink', 'OGModeGate', 'OGPipSeat'],
  spider: ['OGModeGate'], nonogram: ['OGModeGate', 'OGLinkLate', 'OGCollectArt'],
  calcudoku: ['OGLinkHint', 'OGLinkLate'], futoshiki: ['OGLinkHint', 'OGLinkLate'], skyscrapers: ['OGLinkHint', 'OGLinkLate'],
  dice: ['OGLink', 'OGMail', 'OGModeGate', 'OGMasteryArt'],
};

// Home (index.html): the menu draws My games at the end of js/menu/draw.js. Its Linked games cards (Rewards, Pip Town,
// festivals), their art, backup and effects come after, deferred. Paths are under js/.
const HOME_DEFER = ['mail', 'link-data', 'link', 'link-week', 'link-town', 'collect-data', 'collect-looks', 'link-collect', 'link-fest',
  'link-ui', 'link-book', 'menu/rewards', 'town-art', 'town-pop-art', 'mastery-art', 'town-scenes', 'town-scene-climb',
  'menu/town-card', 'collect-art', 'collect-art6', 'collect-art8', 'collect-art9', 'menu/fest-card', 'menu/fest-season', 'backup', 'backup-ui', 'fx'];

function keepSet(game) {
  const keep = new Set(), todo = (NEEDS[game] || []).map((g) => GLOBAL[g]);
  while (todo.length) { const f = todo.pop(); if (keep.has(f)) continue; keep.add(f); (META[f] || []).forEach((d) => todo.push(d)); }
  return keep;
}

// Every page but stats/ (a redirect). game: the games/<id> folder, 'home' for index.html, null for the other pages.
function pages() {
  const ids = fs.readdirSync(path.join(ROOT, 'games')).filter((id) => fs.existsSync(path.join(ROOT, 'games', id, 'index.html')));
  const out = ids.map((id) => ({ game: id, file: path.join('games', id, 'index.html') }))
    .concat([{ game: 'xiangqi', file: 'games/xiangqi/puzzles.html' }, { game: 'chess', file: 'games/chess/puzzles.html' }, { game: 'home', file: 'index.html' }]);
  const known = new Set(out.map((p) => p.file));
  execFileSync('git', ['ls-files', '*.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)
    .filter((f) => !known.has(f) && f !== 'stats/index.html' && !/^tests\//.test(f)).forEach((f) => out.push({ game: null, file: f }));
  return out;
}

const TAG = /^  <script(?: defer)? src="([^"]+)"([^>]*)><\/script>$/;
// The page as the plan says: the <script> block at the end of <body> all `defer` (the CSP meta tag stops Chrome's
// preload scanner, and a deferred tag is fetched as soon as the parser meets it, so the files still come in parallel);
// on a game page and Home the late meta files move to the end of the block, after the game's own files and js/app.js.
// The order the files run in is the block's order. theme.js in <head> stays a plain tag (the theme before first paint).
function plan(html, game) {
  const keep = keepSet(game), home = game === 'home';
  const lines = html.split('\n'), b = lines.findIndex((l) => /^<body\b/.test(l));
  const at = []; lines.forEach((l, i) => { if (i > b && TAG.test(l)) at.push(i); });
  if (!at.length) return html;
  const tags = at.map((i) => { const m = TAG.exec(lines[i]), n = /(?:^|\/)js\/((?:menu\/)?[a-z0-9-]+)\.js$/.exec(m[1]); return { src: m[1], rest: m[2], name: n && n[1] }; });
  const late = (t) => !!t.name && !!game && (home ? HOME_DEFER.includes(t.name) : (t.name in META) && !keep.has(t.name));
  const out = tags.filter((t) => !late(t)).concat(tags.filter(late)).map((t) => '  <script defer src="' + t.src + '"' + t.rest + '></script>');
  at.forEach((i, k) => { lines[i] = out[k]; });
  return lines.join('\n');
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  let bad = 0;
  pages().forEach((p) => {
    const f = path.join(ROOT, p.file), html = fs.readFileSync(f, 'utf8'), out = plan(html, p.game);
    if (out === html) return;
    bad++;
    if (check) console.log('differs: ' + p.file); else fs.writeFileSync(f, out);
  });
  if (check && bad) process.exit(1);
  if (!check) console.log('pages rewritten: ' + bad);
}

module.exports = { plan, pages, keepSet, META, NEEDS, HOME_DEFER };
