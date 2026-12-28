// Browser test for Linked games Phase 4 (v1.228.0). At 390 and 320, light: the Home Pip Town card (after a stamp), the
// Pip Town page (8 streets, one lot a game, light only) with Build, Light up and Raise the flag for Pennies; the wardrobe (buy
// a Beanie, claim an earned Knight helm, wear it); the Passport's Missed dailies: buy a ticket, Sudoku opens that day's
// daily, the win puts a late stick (no daily tick) with the toast; the switch off hides the card and the missed list.
// No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-link4.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link4');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
// One lot a Linked game: the count grows with each new game, so it is read from the rules (was 51).
const LOTS = (() => { const L = require('../js/link.js'); return L.townOf(L.read({ getItem: () => null, setItem() {} })).all; })();

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8625-8649').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(400); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f, fullPage: true }); };

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const link = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1') || 'null'));
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

      // 1. Fresh Home: no town card before a stamp
      await go(BASE);
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); });
      await go(BASE);
      check(!(await page.isVisible('#twc')), tag + ': no Pip Town card before a stamp');

      // 2. A Sudoku win (a stamp), 100 Pennies: Home shows the card
      await page.evaluate(() => { Stats.record('sudoku', { result: 'win', level: 'easy', extra: { mistakes: 0 } }); Stats.record('chess', { result: 'win', extra: {} });
        const s = OGLink.read(localStorage); s.coins = 200; localStorage.setItem('og.link.v1', JSON.stringify(s)); });
      await go(BASE);
      check(await page.isVisible('#twc'), tag + ': Pip Town card shows');
      check((await page.textContent('#twc-n')).includes('0 of ' + LOTS + ' built'), tag + ': 0 of ' + LOTS + ' built');
      check((await page.textContent('#twc-r')).includes('2 lots ready'), tag + ': 2 ready: ' + await page.textContent('#twc-r'));
      check(await wide(), tag + ': Home no sideways scroll');
      await shot(page, 'after-home-card-' + W, '#twc');

      // 3. Pip Town: 8 streets, 51 lots; build Sudoku (30)
      await page.click('#twc');
      await page.waitForSelector('#tw-streets .tw-street');
      check(await page.locator('.tw-street').count() === 8 && await page.locator('.tw-lot').count() === LOTS, tag + ': 8 streets, ' + LOTS + ' lots');
      check(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', tag + ': Town is light');
      check(await page.locator('.tw-lot.tw-can').count() === 2, tag + ': 2 lots can build');
      await page.click('.tw-lot[data-game="sudoku"]');
      check(await page.isVisible('#tw-lot'), tag + ': lot sheet opens');
      check((await page.textContent('#tw-lot-go')).includes('Build · 30'), tag + ': Build · 30');
      await page.click('#tw-lot-go');
      check((await link()).town.sudoku === 1 && (await link()).coins === 170, tag + ': built, -30');
      check((await page.textContent('#tw-lot-say')).includes('Built!'), tag + ': said Built');
      check(await page.isDisabled('#tw-lot-go') && (await page.textContent('#tw-lot-days')).includes('1 of 5 play days'), tag + ': light up waits for 5 days');
      await shot(page, 'after-lot-' + W, '#tw-lot');
      await page.click('#tw-lot [data-close]');
      // 12 play days: light up (40) and the flag (60)
      await page.evaluate(() => { const s = OGLink.read(localStorage); s.pd.sudoku = 12; s.pd.chess = 5; localStorage.setItem('og.link.v1', JSON.stringify(s)); });
      await go(BASE + 'town/');
      await page.click('.tw-lot[data-game="sudoku"]');
      await page.click('#tw-lot-go');
      await page.click('#tw-lot-go');
      check((await link()).town.sudoku === 3 && (await link()).coins === 70, tag + ': lit and flag, -100');
      check(await page.isHidden('#tw-lot-go') && (await page.textContent('#tw-lot-st')).includes('flag up'), tag + ': fully grown');
      await page.click('#tw-lot [data-close]');
      check(await page.locator('.tw-lot.tw-l3[data-game="sudoku"]').count() === 1 && await page.locator('.tw-lot[data-game="sudoku"] .tw-flag').count() === 1, tag + ': the flag shows');
      check(await wide(), tag + ': Town no sideways scroll');
      await page.evaluate(() => window.scrollTo(0, 0));
      await shot(page, 'after-town-' + W);

      // 4. Wardrobe: buy a Beanie (10), it goes on; Knight helm (5 Chess days) is ready to claim
      await page.click('#tw-dress');
      check(await page.isVisible('#tw-ward'), tag + ': wardrobe opens');
      check(await page.locator('#tw-items .tw-item').count() === 9, tag + ': 9 hats');   // v1.239.0 + Kite cap, Umbrella hat; v1.240.0 + Lion hat
      await page.click('#tw-items .tw-item:has-text("Beanie") .btn');
      check((await link()).wear.hat === 'avatar.hat.beanie' && (await link()).coins === 60, tag + ': Beanie bought and worn');
      check((await page.textContent('#tw-ward-say')).includes('Beanie'), tag + ': said');
      const kn = page.locator('#tw-items .tw-item:has-text("Knight helm") .btn');
      check((await kn.textContent()) === 'Claim', tag + ': Knight helm Claim');
      await kn.click();
      check(!!(await link()).own['avatar.hat.knight'] && (await link()).wear.hat === 'avatar.hat.knight', tag + ': Knight helm claimed and worn');
      await page.click('#tw-tab-coat');
      check(await page.locator('#tw-items .tw-item').count() === 6, tag + ': 6 coats');   // v1.239.0 + Snow coat
      check(await page.locator('#tw-items .tw-item:has-text("Climber") a.btn').count() === 1, tag + ': a locked coat has Go');
      await page.click('#tw-tab-hat');
      await shot(page, 'after-wardrobe-' + W, '#tw-ward');
      await page.click('#tw-ward [data-close]');
      check((await page.getAttribute('#tw-me .tw-pip', 'aria-label')).includes('Knight helm'), tag + ': Pip wears it on the hill');

      // 5. Passport: Missed dailies; buy Sudoku's newest missed day; the game opens that day's daily; a win puts a late stick
      await go(BASE + 'passport/');
      check(await page.isVisible('#pl-late') && await page.locator('#pl-rows .pl-row').count() === 8, tag + ': Missed dailies: 8 games (v1.230.0 +Nonogram, Codewords, Letter Sums)');
      check((await page.textContent('#pl-town')).includes('1 of ' + LOTS + ' built'), tag + ': Pip Town row');
      check(await wide(), tag + ': Passport no sideways scroll');
      await shot(page, 'after-missed-' + W, '#pl-late');
      const pick = await page.evaluate(() => OGLink.lateOf(OGLink.read(localStorage)).games[0].pick);
      await page.click('#pl-rows .pl-row:first-child .pl-b');
      await page.waitForURL(/games\/sudoku\//);
      await sleep(1200);
      const sd = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1') || 'null'));
      check(sd && sd.daily === pick.replace(/-/g, ''), tag + ': Sudoku plays the daily of ' + pick + ': ' + (sd && sd.daily));
      check((await link()).coins === 57 && (await link()).late.open.sudoku === pick, tag + ': ticket bought, -3');
      check((await page.textContent('#status')).includes('Missed daily'), tag + ': said Missed daily');
      check(!(await page.isVisible('#daily-tag')), tag + ': not shown as today\'s daily');
      await shot(page, 'after-sudoku-late-' + W);
      // Solve it: fill every empty cell with its answer
      const empty = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('og.sudoku.v1')); const a = []; for (let i = 0; i < 81; i++) if (!s.values[i]) a.push([i, s.solution[i]]); return a; });
      const cells = page.locator('#board .cell');
      for (const [i, v] of empty) { await cells.nth(i).click(); await page.keyboard.press(String(v)); }
      await sleep(700);
      const l5 = await link();
      check(l5.late.done.sudoku && l5.late.done.sudoku.includes(pick) && !l5.late.open.sudoku, tag + ': late stick for ' + pick);
      check(!(l5.dsticks.sudoku || []).includes(pick), tag + ': no daily tick');
      check((await page.textContent('#ov-text')).includes('past daily'), tag + ': says a past daily');
      await page.waitForSelector('.ln-toast:not([hidden])', { timeout: 3000 }).catch(() => {});
      check((await page.textContent('.ln-toast').catch(() => '')).includes('Missed daily won'), tag + ': toast: Missed daily won');
      await go(BASE + 'passport/');
      check(await page.locator('#pl-rows .pl-row:first-child .pl-d.late').count() === 1, tag + ': the late stick shows');
      check(await page.isDisabled('#pl-rows .pl-row:nth-child(2) .pl-b'), tag + ': one missed daily a day');
      const logTxt = await page.evaluate(() => { document.querySelector('.pp-log').open = true; return document.getElementById('pp-log').textContent; });
      check(logTxt.includes('Pip Town ·') && logTxt.includes('Bought a look') && logTxt.includes('Missed daily won'), tag + ': log rows');

      // 6. Switch off: the Home card and the missed card hide; the Town says off; Pip keeps its look
      await page.evaluate(() => OGLink.setOn(localStorage, false));
      await go(BASE);
      check(!(await page.isVisible('#twc')), tag + ': off: no Home card');
      await go(BASE + 'passport/');
      check(!(await page.isVisible('#pl-late')), tag + ': off: no Missed dailies');
      await go(BASE + 'town/');
      check(await page.isVisible('#tw-off') && await page.locator('.tw-lot.tw-can').count() === 0, tag + ': off: Town says so, nothing to build');
      check((await link()).wear.hat === 'avatar.hat.knight', tag + ': off: the look stays');
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-link4: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
