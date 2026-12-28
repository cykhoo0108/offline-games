// Browser test for Chinese Chess puzzles (v1.246.0, games/xiangqi/puzzles.html). Dev-only, not shipped.
// List, tiles, a good line to mate, a wrong move refuted and taken back, hints and stars, a defend puzzle, the daily,
// the New game box's Puzzles button, light and dark at 390 and 320, offline (no outside request).
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-xiangqi-puzzles.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const XP = require('../games/xiangqi/xiangqi-puzzle.js');
const LIST = require('../games/xiangqi/data/puzzles.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-xiangqi-puzzles');
const PORT = require('./e2e-port').freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const PZ = BASE + 'games/xiangqi/puzzles.html';

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:' + PORT) && !r.url().startsWith('data:')) outside.push(r.url()); });
  const shot = (name) => page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true });
  const tap = (i) => page.click(`#board .pt[data-i="${i}"]`);
  const ready = () => page.waitForFunction(() => document.getElementById('board').dataset.state !== 'busy', null, { timeout: 8000 });
  const playMove = async (m) => { const [f, t] = XP.mv(m); await tap(f); await tap(t); };
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.xiangqi.puzzles') || 'null'));
  // A fresh load each time (a goto to the same URL with only a new #hash would not reload the page).
  const open = async (hash) => { await page.goto('about:blank'); await page.goto(PZ + (hash || '')); };
  const st = () => page.evaluate(() => { const s = window.XQPuzzleUI.s; return { moves: s.st.moves.length, wrong: s.wrong, hints: s.hints, done: s.done, left: s.left }; });

  for (let i = 0; i < 20; i++) { const res = await page.goto(BASE).catch(() => null); if (res && res.ok()) break; await new Promise((r) => setTimeout(r, 250)); }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.xiangqi.settings', JSON.stringify({ ftf: false })); });

  // ---- the New game box has Puzzles ----
  await page.goto(BASE + 'games/xiangqi/');
  await page.waitForSelector('#setup.show');
  await page.click('#setup [data-v="puzzles"]');
  check(await page.isVisible('#su-pz'), 'New game box: Puzzles picked, a note shows');
  await Promise.all([page.waitForURL(/puzzles\.html/), page.click('#su-go')]);
  check(/puzzles\.html$/.test(page.url()), 'Start opens the puzzle page');

  // ---- list ----
  await page.waitForSelector('#groups .tier');
  const rows = await page.$$eval('#groups .tier', (l) => l.map((b) => b.dataset.g));
  check(rows.join(',') === XP.GROUPS.map((g) => g.id).filter((g) => LIST.some((p) => p.g === g)).join(','), 'list: one row a type: ' + rows.join(','));
  check((await page.textContent('#groups .tier[data-g="m2"] .cnt')).trim() === '0 / ' + LIST.filter((p) => p.g === 'm2').length, 'list: Mate in 2 shows 0 / N');
  check(/Today/.test(await page.textContent('#today .k')) && await page.isVisible('#today .xqp-mini'), 'list: today card with a small board');
  for (const [w, h] of [[390, 844], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h });
    await shot('list-' + w + '-light');
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // ---- v1.246.1 Back on the list: to the Chinese Chess page, New game box open on Versus ----
  check((await page.textContent('header .back')).includes('Back'), 'list: header button is Back');
  await Promise.all([page.waitForURL(/games\/xiangqi\/$/), page.click('header .back')]);
  await page.waitForSelector('#setup.show');
  check(await page.getAttribute('#setup [data-v="two"]', 'aria-pressed') === 'true' || await page.getAttribute('#setup [data-v="cpu"]', 'aria-pressed') === 'true',
    'Back: the New game box is open on Two players or vs computer');
  check(!/new/.test(page.url()), 'Back: ?new is dropped from the address');
  await shot('back-setup-390-light');
  await page.click('#setup [data-v="puzzles"]');
  await Promise.all([page.waitForURL(/puzzles\.html/), page.click('#su-go')]);
  await page.waitForSelector('#groups .tier');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#setup.show');
  check(/games\/xiangqi\/$/.test(page.url()), 'list: Esc goes back to Chinese Chess too');
  await Promise.all([page.waitForURL(/puzzles\.html/), page.click('#setup [data-v="puzzles"]').then(() => page.click('#su-go'))]);
  await page.waitForSelector('#groups .tier');

  // ---- tiles ----
  await page.click('#groups .tier[data-g="m2"]');
  await page.waitForSelector('#scr-tiles:not([hidden]) .tile');
  check((await page.$$('#tiles .tile')).length === LIST.filter((p) => p.g === 'm2').length && await page.isVisible('#tiles .tile.next'), 'tiles: one a puzzle, the next one ringed');
  check((await page.textContent('header .back')).includes('Back'), 'tiles: header button is Back');
  await shot('tiles-390-light');

  // ---- a mate in 2: wrong move first, then the line ----
  const pz = LIST.find((p) => p.id === 'm2-1');
  await page.click('#tiles .tile[data-id="m2-1"]');
  await page.waitForSelector('#scr-play:not([hidden])');
  check((await page.textContent('#goal-t')) === 'Red to move. Mate in 2.', 'play: goal line');
  check(await page.isDisabled('#next'), 'play: Next off until solved');
  await shot('start-390-light');
  const X = require('../games/xiangqi/xiangqi.js');
  const g = X.parse(pz.fen), keys = Object.keys(pz.ok);
  const bad = X.allMoves(g.board, 'r').find((m) => !keys.includes(XP.str(m[0], m[1])) && !g.board[m[1]]);
  await tap(bad[0]); await tap(bad[1]);
  await page.waitForSelector('#strip.bad');
  check((await page.textContent('#strip')).includes('Not this one.'), 'wrong move: Not this one, with why');
  await page.waitForTimeout(300);
  await shot('wrong-390-light');
  await page.waitForFunction(() => document.getElementById('board').dataset.moves === '0' && document.getElementById('board').dataset.state === 'ready', null, { timeout: 8000 });
  check((await st()).wrong === 1, 'wrong move: board slid back, one wrong counted');
  check((await page.$$('header .stars .on')).length === 2, 'wrong move: header shows 2 stars left');
  await page.click('#hint');
  check(await page.isVisible(`#board .pt.hint[data-i="${XP.mv(keys[0])[0]}"]`), 'hint 1: the piece is ringed');
  await page.click('#hint');
  check(await page.isVisible(`#board .pt.hint-t[data-i="${XP.mv(XP.line(pz)[0])[1]}"]`), 'hint 2: its point is marked');
  check(await page.isDisabled('#hint'), 'hint: 2 at most');
  await shot('hint-390-light');
  const line = XP.line(pz);
  await playMove(line[0]);
  await page.waitForFunction(() => document.getElementById('board').dataset.moves === '2', null, { timeout: 8000 });
  await ready();
  check((await page.textContent('#strip')).includes('Good move'), 'good move: their reply played, Good move');
  check((await page.textContent('#goal-t')).includes('Mate in 1 more'), 'good move: goal says 1 more');
  await shot('right-390-light');
  await playMove(line[2]);
  await page.waitForSelector('#won:not([hidden])', { timeout: 8000 });
  await page.waitForTimeout(1200);
  check((await page.textContent('#goal-t')).includes('Solved'), 'mate: Solved');
  check((await page.$$('#won .stars.big .on')).length === 1, 'solved: 1 star (a wrong move and 2 hints)');
  check(await page.isVisible('#stamp') && (await page.textContent('#stamp')).includes('Passport stamp'), 'solved: Passport stamp card');
  let sv = await save();
  check(sv && sv.best['m2-1'] === 1, 'save: best stars kept');
  const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games['xiangqi-puzzle']);
  check(stats && stats.won === 1, 'stats: xiangqi-puzzle solved 1');
  const link = await page.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1') || 'null'));
  check(link && link.stamps && link.stamps.xiangqi, 'Passport: the Chinese Chess stamp landed');
  await shot('solved-390-light');

  // ---- retry clean: 3 stars this time ----
  await page.click('#w-again');
  for (let i = 0; i < line.length; i += 2) {
    await playMove(line[i]);
    if (i + 2 < line.length) { await page.waitForFunction((n) => document.getElementById('board').dataset.moves === String(n), i + 2, { timeout: 8000 }); await ready(); }
  }
  await page.waitForSelector('#won:not([hidden])', { timeout: 8000 });
  check((await save()).best['m2-1'] === 3, 'played again clean: best is 3 stars');
  await page.click('#w-next');
  await page.waitForFunction(() => window.XQPuzzleUI.pz.id !== 'm2-1');
  check((await page.evaluate(() => window.XQPuzzleUI.pz.g)) === 'm2', 'Next: the next Mate in 2');

  // ---- show answer after 3 wrong moves ----
  const p2 = await page.evaluate(() => window.XQPuzzleUI.pz.id), q = LIST.find((p) => p.id === p2), gq = X.parse(q.fen);
  const bad2 = X.allMoves(gq.board, 'r').filter((m) => !Object.keys(q.ok).includes(XP.str(m[0], m[1])) && !gq.board[m[1]]);
  for (let k = 0; k < 3; k++) {
    await tap(bad2[k][0]); await tap(bad2[k][1]);
    await page.waitForFunction(() => window.XQPuzzleUI.s.st.moves.length === 0 && !window.XQPuzzleUI.busy, null, { timeout: 8000 });
  }
  check(await page.isVisible('#show'), 'Show answer after 3 wrong moves');
  await page.click('#show');
  await page.waitForSelector('#won:not([hidden])', { timeout: 15000 });
  check((await save()).best[p2] === 0, 'Show answer: solved with 0 stars');

  // ---- a defend puzzle ----
  const d = LIST.find((p) => p.g === 'def');
  await open('#p=' + d.id);
  await page.waitForSelector('#scr-play:not([hidden])');
  check((await page.textContent('#goal-t')).includes('threatens mate'), 'defend: goal line');
  await playMove(Object.keys(d.ok)[0]);
  await page.waitForSelector('#won:not([hidden])', { timeout: 8000 });
  check((await page.textContent('#won h2')) === 'Safe', 'defend: safe move, their reply, solved');

  // ---- the daily keeps the streak ----
  await open();
  await page.waitForSelector('#play-today');
  await page.click('#play-today');
  const daily = await page.evaluate(() => window.XQPuzzleUI.pz);
  check(daily.g !== 'm1', 'daily: not a Mate in 1');
  const dl = XP.line(daily);
  for (let i = 0; i < dl.length; i += 2) {
    await playMove(dl[i]);
    if (i + 2 < dl.length) { await page.waitForFunction((n) => document.getElementById('board').dataset.moves === String(n), i + 2, { timeout: 8000 }); await ready(); }
  }
  await page.waitForSelector('#won:not([hidden])', { timeout: 8000 });
  sv = await save();
  check(sv.streak === 1 && sv.last, 'daily: streak 1');
  await open();
  await page.waitForSelector('#today .streak');
  check((await page.textContent('#today .streak')).includes('1 day in a row'), 'list: streak shows');

  // ---- dark theme and 320 shots ----
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'dark'));
  for (const w of [390, 320]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 568 });
    await open(); await page.waitForSelector('#groups .tier'); await shot('list-' + w + '-dark');
    await Promise.all([page.waitForURL(/games\/xiangqi\/$/), page.click('header .back')]);
    await page.waitForSelector('#setup.show'); await shot('back-setup-' + w + '-dark');
    await open('#p=m3-1'); await page.waitForSelector('#scr-play:not([hidden])'); await shot('start-' + w + '-dark');
  }
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));
  await open('#p=m3-1'); await page.waitForSelector('#scr-play:not([hidden])'); await shot('start-320-light');
  const bw = await page.evaluate(() => document.getElementById('board').getBoundingClientRect().width);
  check(bw >= 300, '320 wide: the board is ' + Math.round(bw) + ' px');

  // ---- offline: the page and every file it loads come from the cache ----
  await context.setOffline(true);
  await open('#g=m1');
  await page.waitForSelector('#tiles .tile');
  check(true, 'offline: the puzzle page opens with no network');
  const missing = await page.evaluate(async () => {
    const urls = [...document.scripts].map((s) => s.src).filter(Boolean).concat([...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href));
    const out = [];
    for (const u of urls) if (!(await caches.match(u))) out.push(u);
    return out;
  });
  check(!missing.length, 'every script and style is in the cache ' + missing.join(' '));
  await context.setOffline(false);

  check(!outside.length, '0 outside requests ' + outside.slice(0, 3).join(' '));
  check(!errors.length, 'no page errors ' + errors.slice(0, 3).join(' | '));
  await browser.close();
  server.kill();
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
