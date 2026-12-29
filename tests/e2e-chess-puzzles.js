// Browser test for Chess puzzles (v1.248.0, games/chess/puzzles.html). Dev-only, not shipped.
// The New game box's Puzzles, the list, tiles, a wrong move answered and taken back, hints and stars, a good line to
// mate, the solved card with the kind of mate, a promotion, a Black puzzle, Stop the mate, the daily and its streak,
// Back from every screen (the list's Back opens the Chess New game box), light and dark at 390 and 320, offline,
// 0 outside requests.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-chess-puzzles.js [outDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const C = require('../games/chess/chess.js');
const CP = require('../games/chess/chess-puzzle.js');
const LIST = require('../games/chess/data/puzzles.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-chess-puzzles');
const PORT = require('./e2e-port').freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const PZ = BASE + 'games/chess/puzzles.html';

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
  const tapSq = (n) => page.click(`#board .sq[data-sq="${n}"]`);
  const ready = () => page.waitForFunction(() => document.getElementById('board').dataset.state !== 'busy', null, { timeout: 8000 });
  const movesIs = (n) => page.waitForFunction((k) => document.getElementById('board').dataset.moves === String(k) && document.getElementById('board').dataset.state !== 'busy', n, { timeout: 8000 });
  // Plays a token in the page: taps from and to (a castle: the king's end square), then the promotion box.
  const playTk = async (fen, played, tk) => {
    const g = C.replay(fen, played), m = C.find(g, tk);
    if (!m) throw new Error('not legal in test: ' + tk);
    await tapSq(C.name(C.from(m))); await tapSq(C.name(C.to(m)));
    if (C.promo(m)) { await page.waitForSelector('#promo:not([hidden])'); await page.click(`#promo-row .btn[data-t="${C.promo(m)}"]`); }
  };
  const solveLine = async (pz) => {
    const line = CP.line(pz);
    for (let i = 0; i < line.length; i += 2) {
      await playTk(pz.fen, line.slice(0, i), line[i]);
      if (i + 2 < line.length) await movesIs(i + 2);
    }
    await page.waitForSelector('#won:not([hidden])', { timeout: 8000 });
  };
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.chess.puzzles') || 'null'));
  const open = async (hash) => { await page.goto('about:blank'); await page.goto(PZ + (hash || '')); };
  const st = () => page.evaluate(() => { const s = window.CPZPuzzleUI.s; return { moves: s.g.moves.length, wrong: s.wrong, hints: s.hints, done: s.done, left: s.left }; });
  const badMove = (pz) => C.legal(C.parse(pz.fen)).map(C.token).find((t) => !Object.keys(pz.ok).includes(t) && t[0] !== 'O' && !/[nbrq]$/.test(t) &&
    !C.parse(pz.fen).b[C.sqOf(t.slice(2, 4))]);

  for (let i = 0; i < 20; i++) { const res = await page.goto(BASE).catch(() => null); if (res && res.ok()) break; await new Promise((r) => setTimeout(r, 250)); }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.chess.settings', JSON.stringify({ ftf: false })); });

  // ---- the New game box has Puzzles ----
  await page.goto(BASE + 'games/chess/');
  await page.waitForSelector('#setup.show');
  await page.click('#setup [data-v="puzzles"]');
  check(await page.isVisible('#su-pz') && (await page.textContent('#su-go')) === 'Open puzzles', 'New game box: Puzzles picked, a note, Open puzzles');
  await shot('setup-390-light');
  await Promise.all([page.waitForURL(/puzzles\.html/), page.click('#su-go')]);
  check(/puzzles\.html$/.test(page.url()), 'Open puzzles opens the puzzle page');

  // ---- list ----
  await page.waitForSelector('#groups .tier');
  const rows = await page.$$eval('#groups .tier', (l) => l.map((b) => b.dataset.g));
  check(rows.join(',') === CP.GROUPS.map((g) => g.id).join(','), 'list: one row a group: ' + rows.join(','));
  check((await page.textContent('#groups .tier[data-g="m1"] .cnt')).trim() === '0 / ' + LIST.filter((p) => p.g === 'm1').length, 'list: Mate in 1 shows 0 / N');
  check(/Today/.test(await page.textContent('#today .k')) && await page.isVisible('#today .cpz-mini'), 'list: today card with a small board');
  const backOk = await page.waitForFunction(() => document.querySelector('header .back').textContent.includes('Back'), null, { timeout: 3000 }).then(() => true, () => false);
  check(backOk && await page.isVisible('#to-game'), 'list: header says Back, and a Play a game of Chess row: ' + (await page.textContent('header .back')).trim());

  // ---- tiles ----
  await page.click('#groups .tier[data-g="m2"]');
  await page.waitForSelector('#scr-tiles:not([hidden]) .tile');
  check((await page.$$('#tiles .tile')).length === LIST.filter((p) => p.g === 'm2').length && await page.isVisible('#tiles .tile.next'), 'tiles: one a puzzle, the next one ringed');

  // ---- a mate in 2: wrong move first, then hints, then the line ----
  const pz = LIST.find((p) => p.g === 'm2' && CP.side(p) === 'w');
  await page.click(`#tiles .tile[data-id="${pz.id}"]`);
  await page.waitForSelector('#scr-play:not([hidden])');
  check((await page.textContent('#goal-t')) === 'White to move. Mate in 2.', 'play: goal line');
  check(await page.isDisabled('#next'), 'play: Next off until solved');
  const bad = badMove(pz);
  await playTk(pz.fen, [], bad);
  await page.waitForSelector('#strip.bad');
  check((await page.textContent('#strip')).includes('Not this one.'), 'wrong move: Not this one, with why');
  check(await page.evaluate(() => document.getElementById('wrap').classList.contains('shake')), 'wrong move: the board shakes');
  await page.waitForTimeout(400);
  await shot('wrong-390-light');
  await movesIs(0);
  check((await st()).wrong === 1, 'wrong move: board slid back, one wrong counted');
  check((await page.$$('header .stars .on')).length === 2, 'wrong move: header shows 2 stars left');
  const g0 = C.create(pz.fen), k0 = C.find(g0, Object.keys(pz.ok)[0]);
  await page.click('#hint');
  check(await page.isVisible(`#board .sq.hint[data-sq="${C.name(C.from(k0))}"]`), 'hint 1: the piece lights up');
  await shot('hint-390-light');
  await page.click('#hint');
  check(await page.isVisible(`#board .sq.hint-t[data-sq="${C.name(C.to(C.find(g0, CP.line(pz)[0])))}"]`), 'hint 2: its square is marked');
  check(await page.isDisabled('#hint'), 'hint: 2 at most');
  const line = CP.line(pz);
  await playTk(pz.fen, [], line[0]);
  await movesIs(2);
  check((await page.textContent('#strip')).includes('Good move'), 'good move: their reply played, Good move');
  check((await page.textContent('#goal-t')).includes('Mate in 1 more'), 'good move: goal says 1 more');
  await playTk(pz.fen, line.slice(0, 2), line[2]);
  await page.waitForSelector('#won:not([hidden])', { timeout: 8000 });
  await page.waitForTimeout(1200);
  check((await page.textContent('#goal-t')).includes('Solved'), 'mate: Solved');
  check((await page.$$('#won .stars.big .on')).length === 1, 'solved: 1 star (a wrong move and 2 hints)');
  check(await page.isVisible('#stamp') && (await page.textContent('#stamp')).includes('Passport stamp'), 'solved: Passport stamp card');
  let sv = await save();
  check(sv && sv.best[pz.id] === 1, 'save: best stars kept');
  const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1')).games['chess-puzzle']);
  check(stats && stats.won === 1, 'stats: chess-puzzle solved 1');
  const link = await page.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1') || 'null'));
  check(link && link.stamps && link.stamps.chess, 'Passport: the Chess stamp landed');
  await shot('solved-390-light');

  // ---- retry clean: 3 stars; Next ----
  await page.click('#w-again');
  await solveLine(pz);
  check((await save()).best[pz.id] === 3, 'played again clean: best is 3 stars');
  await page.click('#w-next');
  await page.waitForFunction((id) => window.CPZPuzzleUI.pz.id !== id, pz.id);
  check((await page.evaluate(() => window.CPZPuzzleUI.pz.g)) === 'm2', 'Next: the next Mate in 2');

  // ---- show answer after 3 wrong moves ----
  const q = LIST.find((p) => p.id === (LIST.find((x) => x.id === 'm2-2') ? 'm2-2' : 'm2-3'));
  await open('#p=' + q.id);
  await page.waitForSelector('#scr-play:not([hidden])');
  const bads = C.legal(C.parse(q.fen)).map(C.token).filter((t) => !Object.keys(q.ok).includes(t) && t[0] !== 'O' && !/[nbrq]$/.test(t));
  for (let k = 0; k < 3; k++) { await playTk(q.fen, [], bads[k]); await page.waitForFunction(() => window.CPZPuzzleUI.s.g.moves.length === 0 && !window.CPZPuzzleUI.busy, null, { timeout: 8000 }); }
  check(await page.isVisible('#show'), 'Show answer after 3 wrong moves');
  await page.click('#show');
  await page.waitForSelector('#won:not([hidden])', { timeout: 15000 });
  check((await save()).best[q.id] === 0, 'Show answer: solved with 0 stars');

  // ---- Mate in 1: the kind of mate on the solved card; a promotion; a Black puzzle ----
  const m1 = LIST.find((p) => p.g === 'm1' && p.pat === 'smother') || LIST.find((p) => p.g === 'm1');
  await open('#p=' + m1.id);
  await page.waitForSelector('#scr-play:not([hidden])');
  await solveLine(m1);
  check((await page.textContent('#won .pat')) === CP.PATTERNS[m1.pat], 'Mate in 1: the card names the mate: ' + CP.PATTERNS[m1.pat]);
  const pr = LIST.find((p) => p.g === 'm1' && p.pat === 'promo');
  if (pr) {
    await open('#p=' + pr.id);
    await page.waitForSelector('#scr-play:not([hidden])');
    const tk = Object.keys(pr.ok)[0], m = C.find(C.create(pr.fen), tk);
    await tapSq(C.name(C.from(m))); await tapSq(C.name(C.to(m)));
    await page.waitForSelector('#promo:not([hidden])');
    await shot('promo-390-light');
    await page.click(`#promo-row .btn[data-t="${C.promo(m)}"]`);
    await page.waitForSelector('#won:not([hidden])', { timeout: 8000 });
    check(true, 'promotion: the box picks the piece, and it mates');
  }
  const pb = LIST.find((p) => p.g === 'm1' && CP.side(p) === 'b');
  await open('#p=' + pb.id);
  await page.waitForSelector('#scr-play:not([hidden])');
  check((await page.getAttribute('#board .sq:first-child', 'data-sq')) === 'h1' && (await page.textContent('#goal-t')).startsWith('Black'), 'Black to move: the board is turned, Black at the bottom');
  await solveLine(pb);

  // ---- Stop the mate ----
  const d = LIST.find((p) => p.g === 'def');
  await open('#p=' + d.id);
  await page.waitForSelector('#scr-play:not([hidden])');
  check((await page.textContent('#goal-t')).includes('threatens mate'), 'stop the mate: goal line');
  await playTk(d.fen, [], Object.keys(d.ok)[0]);
  await page.waitForSelector('#won:not([hidden])', { timeout: 8000 });
  check((await page.textContent('#won h2')) === 'Safe', 'stop the mate: safe move, their reply, solved');

  // ---- the daily keeps the streak ----
  await open();
  await page.waitForSelector('#play-today');
  await page.click('#play-today');
  const daily = await page.evaluate(() => window.CPZPuzzleUI.pz);
  check(daily.g !== 'm1', 'daily: not a Mate in 1');
  if (daily.g === 'def') { await playTk(daily.fen, [], Object.keys(daily.ok)[0]); await page.waitForSelector('#won:not([hidden])', { timeout: 8000 }); }
  else await solveLine(daily);
  sv = await save();
  check(sv.streak === 1 && sv.last, 'daily: streak 1');
  await open();
  await page.waitForSelector('#today .streak');
  check((await page.textContent('#today .streak')).includes('1 day in a row'), 'list: streak shows');

  // ---- Back: play -> tiles -> list -> the Chess New game box ----
  await open('#g=m3');
  await page.waitForSelector('#tiles .tile');
  await page.click('#tiles .tile');
  await page.waitForSelector('#scr-play:not([hidden])');
  await page.click('header .back');
  check(await page.isVisible('#scr-tiles'), 'Back from a puzzle: the tiles');
  await page.click('header .back');
  check(await page.isVisible('#scr-list'), 'Back from the tiles: the list');
  await Promise.all([page.waitForURL(/games\/chess\/(index\.html)?(\?new)?$/), page.click('header .back')]);
  await page.waitForSelector('#setup.show', { timeout: 5000 });
  check(true, 'Back from the list: the Chess New game box is open');
  await page.click('#setup [data-v="cpu"]');
  check(await page.isVisible('#su-cpu') && (await page.textContent('#su-go')) === 'Start', 'New game box: The computer is one tap away');

  // ---- every screen at 390 and 320, light and dark ----
  const m3 = LIST.find((p) => p.g === 'm3');
  for (const theme of ['light', 'dark']) {
    for (const [w, h] of [[390, 844], [320, 568]]) {
      await page.evaluate((t) => localStorage.setItem('og.theme.v1', t), theme);
      await page.setViewportSize({ width: w, height: h });
      const tag = w + '-' + theme;
      await open(); await page.waitForSelector('#groups .tier'); await shot('list-' + tag);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      check(sw <= w, tag + ': list fits the width (' + sw + ')');
      await open('#p=' + m3.id); await page.waitForSelector('#scr-play:not([hidden])'); await shot('start-' + tag);
      const bw = await page.evaluate(() => document.getElementById('board').getBoundingClientRect().width);
      check(bw >= Math.min(296, w - 10) && await page.evaluate(() => document.documentElement.scrollWidth) <= w, tag + ': board ' + Math.round(bw) + ' px, fits');
      await playTk(m3.fen, [], badMove(m3)); await page.waitForSelector('#strip.bad'); await page.waitForTimeout(350); await shot('wrong-' + tag);
      await movesIs(0);
      await page.click('#hint'); await shot('hint-' + tag);
      await solveLine(m3); await page.waitForTimeout(1200); await shot('solved-' + tag);
      check(await page.isVisible('#won'), tag + ': solved card');
      await page.click('#w-list'); await page.click('header .back');
      check(await page.isVisible('#scr-list'), tag + ': Back to the list');
    }
  }
  await page.evaluate(() => localStorage.setItem('og.theme.v1', 'light'));
  await page.setViewportSize({ width: 390, height: 844 });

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
