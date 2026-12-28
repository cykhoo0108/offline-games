// Browser test for Pip Climb Mastery (v1.231.0, offline-apps-design/linked-games/mastery/DESIGN.md). At 390 and 320, light:
// a fresh save sees 0 of 51 in Pip Climb's Mastery sheet; a seeded record (og.dice.meta.v1 won.w) shows its pennants,
// trophies and the Warrior banner in the sheet, a new win's toast, Pip Town's Climb Yard under Adventure Street and its
// plot sheet, the Passport Collection's Pip Climb filter with Ready and Claim; Linked games off still shows every piece.
// No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-mastery.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-mastery');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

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
// sword L3+7, fire L3+5, tower L3+9: trophies; dual, long, longbow, bear: pennants; oak Zen, hands '?', short L1: nothing.
const META = { pips: 0, earned: 0, own: [], wonV: 1, won: { c: {}, w: { sword: { 3: 7 }, dual: { 3: 0 }, long: { 3: 2 }, fire: { 3: 5 }, longbow: { 3: 3 }, short: { 1: 0 }, tower: { 3: 9 }, bear: { 3: 0 }, oak: { z: 0 }, hands: { '?': 0 } } } };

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
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', serviceWorkers: 'block' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const txt = (sel) => page.textContent(sel);

      // 1. Fresh save: Pip Climb's Mastery sheet, 0 of 51, the Armsmaster a secret
      await go(BASE);
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); localStorage.setItem('og.dice.tut.v1', '1'); });
      await go(BASE + 'games/dice/');
      check((await txt('#mastery-sub')).includes('0 of 51'), tag + ': fresh: Mastery 0 of 51');
      await page.click('#mastery-open');
      check(await page.isVisible('#mastery'), tag + ': the Mastery sheet opens');
      check(await page.locator('#mastery .ms-t').count() === 44 && await page.locator('#mastery .ms-t.on').count() === 0, tag + ': fresh: 44 ticks, none on');
      check(await page.locator('#mastery .ms-cls').count() === 6, tag + ': 6 class blocks');
      check((await txt('#mastery')).includes('Secret weapon') && !(await txt('#mastery')).includes('Armsmaster'), tag + ': the Armsmaster stays a secret');
      check(!/L5/.test(await txt('#mastery')), tag + ': no L5 anywhere');
      check(await wide(), tag + ': Pip Climb no sideways scroll');
      await page.click('#mastery [data-close]');
      check(!(await page.isVisible('#mastery')), tag + ': the sheet closes');

      // 2. A seeded record: 11 pieces; ticks; a new win's toast
      await page.evaluate((m) => localStorage.setItem('og.dice.meta.v1', JSON.stringify(m)), META);
      await go(BASE + 'games/dice/');
      check((await txt('#mastery-sub')).includes('11 of 51'), tag + ': seeded: 11 of 51');
      await page.click('#mastery-open');
      check(await page.locator('#mastery .ms-t.on').count() === 10, tag + ': 7 L3 ticks and 3 L3+5 ticks');
      check(await page.locator('#mastery .ms-t.gold.on').count() === 3, tag + ': 3 gold');
      check((await txt('#mastery .ms-cls:first-of-type h3')).includes('Banner up'), tag + ': Warrior banner up');
      check((await txt('#mastery .ms-tower')).includes('3 of 22'), tag + ': Climb Tower 3 of 22');
      await shot(page, 'after-climb-mastery-' + W, '#mastery');
      await page.click('#mastery [data-close]');
      await page.evaluate(() => {
        var b = DiceUI.masteryMet(), m = JSON.parse(localStorage.getItem('og.dice.meta.v1'));
        m.won.w.owl = { 3: 5 }; localStorage.setItem('og.dice.meta.v1', JSON.stringify(m));
        DiceUI.masteryToast(b);
      });
      await sleep(1100);
      const t = await txt('#toast');
      check(t.includes('Owl pennant') && t.includes('gold Owl trophy') && t.includes('Pip Town'), tag + ': a new win says its pieces: ' + t);
      check((await txt('#mastery-sub')).includes('13 of 51'), tag + ': the count moves to 13');

      // 3. Pip Town: the Climb Yard under Adventure Street, plots and the sheet
      await go(BASE + 'town/');
      check(await page.evaluate(() => { var y = document.getElementById('cy'); return !!y && !!y.previousElementSibling.querySelector('#tw-h-adventure'); }), tag + ': the Yard sits under Adventure Street');
      check((await txt('#cy .tw-sn small')).includes('13 of 51'), tag + ': Yard 13 of 51');
      check(await page.locator('#cy .cy-plot').count() === 6 && await page.locator('#cy .cy-p').count() === 22, tag + ': 6 plots, 22 posts');
      check((await txt('#cy .cy-tw')).includes('3 of 22') || (await txt('#cy .cy-tw')).includes('4 of 22'), tag + ': the tower count');
      check(await page.locator('#cy .cy-plot.ready').count() >= 1, tag + ': Ready plots shine');
      check(await wide(), tag + ': Town no sideways scroll');
      await shot(page, 'after-town-yard-' + W, '#cy');
      await page.click('#cy .cy-plot[data-cls="warrior"]');
      check(await page.isVisible('#cy-sheet'), tag + ': the plot sheet opens');
      check(await page.locator('#cy-sheet .cy-tick.on').count() === 6, tag + ': Warrior: 4 L3 + 2 L3+5');
      check((await txt('#cy-sh-st')).includes('banner is up'), tag + ': banner line');
      await shot(page, 'after-town-sheet-' + W, '#cy-sheet');
      await page.click('#cy-sheet [data-close]');

      // 4. Collection: the Pip Climb filter, Ready, Claim
      await go(BASE + 'passport/#collection');
      await page.click('#cl-filt [data-f="climb"]');
      check(await page.locator('#cl-list .cl-blk').count() === 7, tag + ': 6 class blocks + the tower');
      check(await page.locator('#cl-list .cl-tile').count() === 51, tag + ': 51 tiles');
      check(await page.locator('#cl-list .cl-tile.ready').count() === 13, tag + ': 13 Ready');
      check((await txt('#cl-list')).includes('Win L3 with the Short Bow') && (await txt('#cl-list')).includes('Win L3+5 or higher with the Long Bow'), tag + ': task text');
      check(await wide(), tag + ': Collection no sideways scroll');
      await shot(page, 'after-collect-climb-' + W, '#cl');
      await page.click('#cl-list [data-id="dice.trophy.fire"]');
      check((await txt('#cl-sheet')).includes('a Pip Town piece'), tag + ': the sheet says Pip Town piece');
      await page.click('#cl-sheet [data-act="claim"]');
      await sleep(300);
      check(await page.evaluate(() => !!JSON.parse(localStorage.getItem('og.link.v1')).own['dice.trophy.fire']), tag + ': claimed');
      await page.evaluate(() => { var x = document.querySelector('#cl-sheet [data-act="x"]'); if (x) x.click(); });
      await page.click('#cl-filt [data-f="sets"]');
      check((await txt('#cl-list')).includes('Climb Master') && (await txt('#cl-list')).includes('gold trophies'), tag + ': Climb Master set');

      // 5. Linked games off: Pip Climb and Pip Town still show the pieces
      await page.evaluate(() => OGLink.setOn(localStorage, false));
      await go(BASE + 'town/');
      check((await txt('#cy .tw-sn small')).includes('13 of 51'), tag + ': off: the Yard still shows 13');
      await go(BASE + 'games/dice/');
      await page.click('#mastery-open');
      check((await txt('#mastery .ms-note')).includes('Linked games is off'), tag + ': off: the sheet says so');
      check(await page.locator('#mastery .ms-t.on').count() === 12, tag + ': off: ticks still on');
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-mastery: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
