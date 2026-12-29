// Browser test for Pip Rows. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8700-8789] node tests/e2e-piprows.js [outDir] [shotsDir]
// Screens at 390 and 320, light and dark; solo vs bots (roll, step 1, step 2, undo, pass, miss, lock, end, stats),
// pass the phone (cover, names), daily and codes, peek, keys, reload, offline, 0 outside requests.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const R = require('../games/piprows/piprows.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-piprows');
const SHOTS = process.argv[3] || OUT;
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.piprows.v1';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (!ok) { console.log('FAIL ' + msg); failures++; } else { passes++; if (process.env.VERBOSE) console.log('PASS ' + msg); }
}
function free(p) {
  return new Promise((res) => {
    const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)));
    s.listen(p, '127.0.0.1');
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 30; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/piprows/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  async function ctx(w, theme, reduced) {
    const c = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: reduced === false ? 'no-preference' : 'reduce', colorScheme: theme || 'light' });
    c.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://127.0.0.1:' + PORT) && !u.startsWith('data:') && !u.startsWith('blob:')) outside.add(u); });
    const page = await c.newPage();
    page.on('pageerror', (e) => errors.push(w + ' ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(w + ' ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    return { c, page };
  }
  const save = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const stats = (page) => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.piprows || null; });
  async function fresh(page, settings, st) {
    await page.goto(BASE + 'credits.html');
    await page.evaluate(([k, s, g]) => {
      localStorage.clear();
      localStorage.setItem('og.theme', 'auto');
      if (s) localStorage.setItem('og.piprows.settings', JSON.stringify(s));
      if (g) localStorage.setItem(k, JSON.stringify(g));
    }, [KEY, settings || null, st || null]);
    await page.goto(GAME);
    await page.waitForSelector('#v-setup:not([hidden]), #v-play:not([hidden]), #v-end:not([hidden])');
  }
  const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true });
  const ask = (page) => page.evaluate(() => { const a = window.PipRowsUI.ask(); return a && a.kind; });
  // Play the human's part with simple picks until the game ends (first pick, else skip/pass/roll).
  async function playOut(page, limit) {
    for (let i = 0; i < (limit || 600); i++) {
      if (!(await page.isHidden('#v-end'))) return true;
      if (!(await page.isHidden('#cover'))) { await page.click('#cover-go'); continue; }
      const k = await ask(page);
      if (k === 'roll' || k === 'pass') await page.click('#b-go');
      else if (k === 'white' || k === 'colour') {
        const n = await page.locator('#picks .pick:not(.skip)').count();
        await page.click(n ? '#picks .pick:not(.skip) >> nth=0' : '#picks .pick.skip');
      } else return false;
    }
    return !(await page.isHidden('#v-end'));
  }

  // ---- screens at 390 and 320, light and dark ----
  for (const W of [390, 320]) {
    for (const theme of ['light', 'dark']) {
      const { c, page } = await ctx(W, theme);
      const tag = W + '-' + theme;
      await fresh(page, { mode: 'solo', bots: 2, skill: 'fair' });
      check(await page.isVisible('#v-setup'), tag + ' opens on setup');
      check(await page.getAttribute('html', 'data-theme') === theme, tag + ' theme ' + theme);
      check(await page.getAttribute('#pick-solo', 'aria-pressed') === 'true', tag + ' Solo picked');
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      check(sw <= W, tag + ' setup fits the width (' + sw + ')');
      await shot(page, 'setup-' + tag);
      await page.click('#start');
      await page.waitForSelector('#v-play:not([hidden])');
      check(await ask(page) === 'roll', tag + ' first: Roll');
      check((await page.locator('#players .pl').count()) === 3, tag + ' you + 2 bots');
      await page.click('#b-go');
      check(await ask(page) === 'white', tag + ' after roll: step 1');
      check((await page.locator('#tray .die').count()) === 6, tag + ' 6 dice');
      check((await page.locator('#tray .die.lit').count()) === 2, tag + ' whites lit');
      const lit = await page.locator('#sheet .box.lit').count();
      check(lit >= 1 && lit <= 4, tag + ' lit boxes ' + lit);
      const h = await page.evaluate(() => Math.round(document.querySelector('#picks .pick').getBoundingClientRect().height));
      check(h >= 48, tag + ' pick chips are 48 px (' + h + ')');
      const bw = await page.evaluate(() => Math.round(document.querySelector('#sheet .row').getBoundingClientRect().height));
      check(bw >= 38, tag + ' rows are tall taps (' + bw + ')');
      const sw2 = await page.evaluate(() => document.documentElement.scrollWidth);
      check(sw2 <= W, tag + ' play fits the width (' + sw2 + ')');
      // PR-03: unlit Sun numbers reach 4.5:1 on their box.
      const cr = await page.evaluate(() => {
        const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number);
        const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const b = document.querySelector('#sheet .row.sun .box:not(.lit):not(.x):not(.lock)');
        if (!b) return 0;
        const cs = getComputedStyle(b), a = lum(cs.color), c = lum(cs.backgroundColor);
        return (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05);
      });
      check(cr >= 4.5, tag + ' Sun row numbers ' + cr.toFixed(2) + ':1 contrast (want 4.5)');
      await shot(page, 'step1-' + tag);
      // tap the row (not the box): snaps to the lit box
      const row = page.locator('#sheet .row.tap').first();
      const rb = await row.boundingBox();
      const before = (await save(page)).G.players[0].x.flat().length;
      await page.mouse.click(rb.x + 6, rb.y + rb.height / 2);
      const after = (await save(page)).G.players[0].x.flat().length;
      check(after === before + 1, tag + ' a tap on the row crosses the nearest lit box');
      check(await ask(page) === 'colour', tag + ' then step 2');
      await shot(page, 'step2-' + tag);
      await page.click('#b-undo');
      check(await ask(page) === 'white' && (await save(page)).G.players[0].x.flat().length === before, tag + ' Undo takes it back');
      await page.click('#picks .pick:not(.skip) >> nth=0');
      await page.click('#picks .pick.skip');
      check(await ask(page) === 'pass', tag + ' Done: pass');
      check((await page.textContent('#b-go')).includes('Pass to'), tag + ' Pass to the next');
      await page.click('#b-go');
      check(await ask(page) === 'white' || await ask(page) === 'roll', tag + ' bot turn: ask or next roll');
      // play to the end
      check(await playOut(page), tag + ' plays to the end');
      check((await page.textContent('#end-h')).length > 2, tag + ' end heading');
      check((await page.locator('#tally tbody tr').count()) === 6, tag + ' tally rows');
      const sw3 = await page.evaluate(() => document.documentElement.scrollWidth);
      check(sw3 <= W, tag + ' end fits the width');
      await shot(page, 'end-' + tag);
      const st = await stats(page);
      check(st && st.played === 1, tag + ' Stats.record once');
      await page.reload();
      await page.waitForSelector('#v-end:not([hidden])');
      check((await stats(page)).played === 1, tag + ' reload: still one record');
      await c.close();
    }
  }

  // ---- miss and lock screens (made-up saves) ----
  {
    const { c, page } = await ctx(390, 'light');
    const G = R.newGame('R-00100', [{ name: 'You' }, { name: 'Pip bot', bot: 'fair' }]);
    G.players[0].x = [[0, 2, 3], [1, 4], [0, 2, 3], [1, 4]];
    // a roll where nothing fits for you: white 2 (no 2 left in up rows; Leaf/Sky need 5 crosses for 2)
    let n = 0;
    for (; n < 500; n++) { const d = R.roll(G.seed, n); if (d[0] + d[1] === 2) break; }
    G.n = n;
    G.players[0].x = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [9], [9]];
    await fresh(page, { mode: 'solo', bots: 1, skill: 'fair' }, { G, mode: 'solo', skill: 'fair', daily: null, undo: [], ux: -1, holder: 0, view: 0, rec: false, last: '' });
    await page.click('#b-go');
    const k = await ask(page);
    if (k === 'white') await page.click('#picks .pick.skip');
    if (await ask(page) === 'colour') await page.click('#picks .pick.skip');
    check(await ask(page) === 'pass', 'miss: pass step');
    check(await page.isVisible('#note-on .card-note'), 'miss: Miss! −5 card');
    check(await page.locator('#sheet .miss.new').count() === 1, 'miss: the new miss box is marked');
    await shot(page, 'miss-390-light');
    await page.click('#b-go');
    check((await save(page)).G.players[0].miss === 1, 'miss: counted after Pass');
    await c.close();
  }
  {
    const { c, page } = await ctx(390, 'dark');
    const G = R.newGame('R-00101', [{ name: 'You' }, { name: 'Pip bot', bot: 'fair' }]);
    let n = 0;
    for (; n < 500; n++) { const d = R.roll(G.seed, n); if (d[0] + d[1] === 2) break; }
    G.n = n;
    G.players[0].x = [[0, 2], [1], [0, 1, 2, 4, 6, 7], [2]];
    await fresh(page, { mode: 'solo', bots: 1, skill: 'fair' }, { G, mode: 'solo', skill: 'fair', daily: null, undo: [], ux: -1, holder: 0, view: 0, rec: false, last: '' });
    await page.click('#b-go');
    check(await ask(page) === 'white', 'lock: step 1');
    await page.click('#picks .pick.leaf');
    const s = await save(page);
    check(s.G.locked[2] === 1 && s.G.players[0].lk[2] === 1, 'lock: Leaf 2 locks Leaf');
    check(await page.locator('#sheet .stamp').count() === 1, 'lock: LOCKED stamp');
    check(await page.locator('#tray .die.out').count() === 1, 'lock: the green die is out');
    if (await ask(page) === 'colour') await page.click('#picks .pick.skip');
    check(await page.isVisible('#said .card-note.good'), 'lock: Leaf locked! note');
    await shot(page, 'lock-390-dark');
    await c.close();
  }

  // ---- pass the phone ----
  {
    const { c, page } = await ctx(320, 'light');
    await fresh(page, { mode: 'pass', names: ['Mei', 'Arun', 'Siti'] });
    check(await page.getAttribute('#pick-pass', 'aria-pressed') === 'true', 'pass: picked');
    check(await page.locator('#names input').count() === 3, 'pass: 3 names');
    await page.click('#add');
    check(await page.locator('#names input').count() === 4, 'pass: + Add');
    await page.click('[data-rm="3"]');
    await page.fill('#nm2', 'Siti K');
    await page.click('#start');
    check((await page.textContent('#players')).includes('Mei'), 'pass: names on chips');
    await page.click('#b-go');
    // white goes round: Arun first (after the roller), then Siti, then Mei
    let covers = [];
    for (let i = 0; i < 6 && (await ask(page)) === 'white'; i++) {
      if (!(await page.isHidden('#cover'))) { covers.push(await page.textContent('#cover-h')); if (i === 0) await shot(page, 'cover-320-light'); await page.click('#cover-go'); }
      if (await ask(page) !== 'white') break;
      await page.click('#picks .pick.skip');
    }
    check(covers.length >= 1 && covers[0].includes('Arun'), 'pass: cover names Arun first (' + covers.join(', ') + ')');
    check(await playOut(page), 'pass: plays to the end');
    const st = await stats(page);
    check(st && st.played === 1 && (st.sums.table || 0) === 1, 'pass: recorded as a table game');
    await c.close();
  }

  // ---- daily, code, peek, keys, menu, offline ----
  {
    const { c, page } = await ctx(390, 'light');
    await fresh(page, { mode: 'solo', bots: 1, skill: 'easy' });
    await page.click('#daily');
    const s = await save(page);
    check(s.G.code === R.dailyCode(new Date()) && s.daily === R.dateKey(), 'daily: today\'s code');
    check(await page.isVisible('#daily-tag'), 'daily: tag');
    await page.goto(GAME + '?daily');
    await page.waitForSelector('#daily-tag:not([hidden])');
    check(!page.url().includes('daily') && (await save(page)).G.code === s.G.code, '?daily: opens today\'s daily, drops ?daily');
    const dice1 = (await (async () => { await page.click('#b-go'); return (await save(page)).G.turn.dice; })());
    check(JSON.stringify(dice1) === JSON.stringify(R.roll(s.G.seed, 0)), 'same code, same dice');
    // peek a bot sheet
    await page.click('#players [data-pl="1"]');
    check(await page.isVisible('#peek'), 'peek: opens');
    check((await page.textContent('#peek-h')).includes('Pip bot'), 'peek: bot sheet');
    await page.keyboard.press('Escape');
    check(!(await page.isVisible('#peek')), 'peek: Esc closes');
    // keys: 1 picks, s skips
    if (await ask(page) === 'white') { await page.keyboard.press('s'); }
    check(await ask(page) !== 'white', 'keys: S skips');
    // reload keeps the game
    await page.reload();
    await page.waitForSelector('#v-play:not([hidden])');
    check((await save(page)).G.code === s.G.code, 'reload: same game');
    // enter a code
    await page.click('#new');
    await page.click('#enter');
    await page.fill('#code-in', 'zz');
    await page.click('#code-form button[type=submit]');
    check((await page.textContent('#code-err')).length > 0, 'code: bad code says so');
    await page.fill('#code-in', 'r-777');
    await page.click('#code-form button[type=submit]');
    check((await save(page)).G.code === 'R-00777', 'code: R-00777 plays');
    // how to play
    await page.click('#how-p');
    check(await page.isVisible('#v-how'), 'how to play opens');
    await page.click('#how-back');
    check(await page.isVisible('#v-play'), 'how: back to the game');
    // menu card + continue line
    await page.click('#b-go');
    if (await ask(page) === 'white') await page.click('#picks .pick.skip');
    if (await ask(page) === 'colour') await page.click('#picks .pick.skip');
    if (await ask(page) === 'pass') await page.click('#b-go');
    await page.goto(BASE);
    await page.waitForSelector('a.card[href="games/piprows/"]', { state: 'attached' });
    check((await page.textContent('a.card[href="games/piprows/"]')).includes('Pip Rows'), 'menu: Pip Rows card');
    // offline: the service worker serves the page
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 }).catch(() => {});
    await c.setOffline(true);
    await page.goto(GAME);
    await page.waitForSelector('#v-play:not([hidden]), #v-setup:not([hidden])');
    check(true, 'offline: the game opens');
    await c.setOffline(false);
    await c.close();
  }
  // ---- motion on (effects class, no errors) ----
  {
    const { c, page } = await ctx(390, 'light', false);
    await fresh(page, { mode: 'solo', bots: 3, skill: 'sharp' });
    await page.click('#start');
    check(await page.evaluate(() => document.documentElement.classList.contains('rows-fx')), 'fx: on with motion');
    await page.click('#b-go');
    check((await page.locator('#players .pl').count()) === 4, 'fx: 3 bots');
    check(await playOut(page), 'fx: Sharp game plays to the end');
    await c.close();
  }

  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].slice(0, 3).join(', ') : ''));
  await browser.close();
  server.kill();
  console.log(`e2e-piprows: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
