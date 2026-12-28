// Browser test for Linked games Phase 2 (v1.226.0). At 390 and 320, light:
// a Medium Chess win (through Stats.record) opens Pip Climb's Short Temper: the toast with Open to Pip Climb; Pip Climb's
// Pacts tab: the Linked pacts panel (6, one opened), Marked Deck's sheet says "Unlock: ..." with Go to Sudoku, Short
// Temper can be bought; Bug Path's Common row 11 Pen Pals: locked boxes with their task, Tally (opened) is bought; the
// Sudoku Challenge: Assist off, a 3rd mistake ends the try (a new shuffled deal next), a clean win (2 mistakes) opens
// Marked Deck; the Passport's Linked unlocks list. No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8600-8624] node tests/e2e-link2.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link2');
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
  const [lo, hi] = (process.env.E2E_PORTS || '8600-8624').split('-').map(Number);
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
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(400); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };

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

      // 1. A Medium Chess win opens Short Temper: the toast
      await go(BASE);
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); });
      await go(BASE + 'games/chess/');
      await page.evaluate(() => Stats.record('chess', { result: 'win', level: 'medium', extra: { medium: 1 } }));
      await page.waitForSelector('.ln-toast:not([hidden])', { timeout: 3000 }).catch(() => {});
      const t1 = await page.textContent('.ln-toast').catch(() => '');
      check(t1.includes('Short Temper is open') && t1.includes('Pip Climb'), tag + ': chess toast: Short Temper is open: ' + t1);
      check(/games\/dice\/$/.test(await page.getAttribute('.ln-toast a', 'href')), tag + ': Open goes to Pip Climb');
      check(!!((await link()).open || {})['dice.pact.p-temper'], tag + ': og.link.v1 open dice.pact.p-temper');
      await shot(page, 'after-toast-chess-' + W);

      // 2. Pip Climb: the Linked pacts panel, Marked Deck locked, Short Temper buyable
      await page.evaluate(() => {
        localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.dice.tipA.v1', '1');
        localStorage.setItem('og.dice.level.v1', JSON.stringify({ won: 3, pick: 3 }));
        localStorage.setItem('og.dice.meta.v1', JSON.stringify({ pips: 100, earned: 100, own: [], played: { warrior: true, magician: true }, used: {}, threats: {}, ach: {} }));
      });
      await go(BASE + 'games/dice/');
      if (await page.isVisible('#pz-cover')) await page.click('#pz-cover');
      await sleep(900);
      const ach = await page.evaluate(() => window.__dice.meta().ach);
      check(ach['p-temper'] === 1, tag + ': Pip Climb took the open into its save (st.ach)');
      await page.click('#treebtn'); await page.waitForSelector('#tree.on');
      await page.click('#tr-tabs [data-tab="pact"]');
      const lk = await page.evaluate(() => { const p = document.querySelector('.trlink'); return p ? { n: p.querySelectorAll('.tnode').length, locks: p.querySelectorAll('.tnd svg').length, h: p.querySelector('.trbr-h').textContent } : null; });
      check(lk && lk.n === 6 && lk.locks === 5 && /open 1\/6/.test(lk.h), tag + ': Linked pacts: 6, 5 locked, open 1/6: ' + JSON.stringify(lk));
      check(await wide(), tag + ': Pacts tab fits');
      await shot(page, 'after-pacts-' + W, '#tree');
      await page.click('.tnode[data-node="p-marked"]');
      const sh = await page.textContent('#tsh-rows');
      check(sh.includes('Unlock: Win a Sudoku Challenge') && /\.\.\/sudoku\/$/.test(await page.getAttribute('#tsh-rows a.tsh-go', 'href')), tag + ': Marked Deck sheet: Unlock task and Go to Sudoku');
      check((await page.textContent('#tsh-buy')) === 'Locked' && await page.isDisabled('#tsh-buy'), tag + ': Marked Deck cannot be bought');
      await shot(page, 'after-sheet-marked-' + W);
      await page.click('#tsh-close');
      await page.click('.tnode[data-node="p-temper"]');
      check((await page.textContent('#tsh-buy')).startsWith('Buy: 30 Pips') && (await page.textContent('#tsh-rows')).includes('Opened in Chess'), tag + ': Short Temper: Buy 30 Pips, opened in Chess');
      await page.click('#tsh-buy');
      check((await page.evaluate(() => window.__dice.meta().own)).includes('p-temper'), tag + ': Short Temper bought');
      await page.click('#tsh-close').catch(() => {});

      // 3. Bug Path: Pen Pals (row 11)
      await page.evaluate(() => {
        const tree = {}; for (let i = 0; i < 10; i++) tree['common:' + i] = 'a';
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best: {}, run: null, crumbs: 500, tree }));
        const L = OGLink.read(localStorage); L.open['bugpath.box.tally'] = OGLink.today(); OGLink.write(localStorage, L);
      });
      await go(BASE + 'games/bugpath/');
      await sleep(600);
      check(await page.evaluate(() => !!(BugPath.ui.save.link && BugPath.ui.save.link.tally)), tag + ': Bug Path took Tally into its save');
      await page.evaluate(() => BugPath.ui.setMode('tree'));
      await sleep(300);
      const pp = await page.evaluate(() => { const r = document.querySelector('.trow.pals'); if (!r) return null; r.scrollIntoView(); return { th: r.querySelector('.th').textContent, lk: [...r.querySelectorAll('.side.lk')].map((b) => b.textContent), open: [...r.querySelectorAll('.side:not(.lk)')].map((b) => b.disabled) }; });
      check(pp && /Row 11/.test(pp.th) && /Pen Pals/.test(pp.th) && pp.lk.length === 2 && pp.lk.every((x) => x.includes('Unlock:')) && pp.open.length === 1 && pp.open[0] === false, tag + ': Pen Pals: 2 locked with Unlock, Tally can be bought: ' + JSON.stringify(pp));
      check(await wide(), tag + ': Bug Path tree fits');
      await shot(page, 'after-penpals-' + W, '.trow.pals');
      await page.click('.trow.pals .side[data-side="a"]');
      check(await page.evaluate(() => BugPath.ui.save.tree['common:10'] === 'a' && BugPath.ui.save.crumbs === 390), tag + ': Tally bought for 110 crumbs');
      check(await page.evaluate(() => document.querySelector('.trow.pals .side[data-side="b"]').disabled), tag + ': Ruler stays locked after the buy');

      // 4. Sudoku Challenge
      await go(BASE + 'games/sudoku/');
      await page.evaluate(() => localStorage.setItem('og.sudoku.settings', JSON.stringify({ assist: true })));
      await page.reload();
      await page.click('#challenge');
      await sleep(300);
      const sv = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.sudoku.v1')));
      let g = await sv();
      check(g.challenge === 1 && ['master', 'extreme'].includes(g.difficulty) && !g.code, tag + ': a Challenge: Master or Extreme, no code: ' + g.difficulty);
      check(await page.isDisabled('#assist') && (await page.getAttribute('#assist', 'aria-pressed')) === 'false' && await page.isVisible('#ch-tag'), tag + ': Assist off and locked, the Challenge tag');
      check((await page.textContent('#mistakes')) === 'Mistakes: 0 of 2', tag + ': Mistakes: 0 of 2');
      const empties = (s) => s.values.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      const put = async (i, v) => { await page.click('.cell[data-i="' + i + '"]'); await page.keyboard.press(String(v)); };
      const wrong = (s, i) => (s.solution[i] % 9) + 1;
      let e = empties(g);
      for (let k = 0; k < 3; k++) { await put(e[k], wrong(g, e[k])); if (k < 2) { await page.click('.cell[data-i="' + e[k] + '"]'); await page.keyboard.press('Backspace'); } }
      await sleep(200);
      check(await page.isVisible('#ch-ov') && (await page.textContent('#ch-title')) === 'Challenge over', tag + ': a 3rd mistake ends the try');
      check((await sv()).lost === true, tag + ': the try is saved as lost (a reload does not reset it)');
      await shot(page, 'after-sudoku-lost-' + W);
      const first = g.puzzle.join('');
      await page.click('#ch-new'); await sleep(300);
      g = await sv();
      check(g.challenge === 1 && g.mistakes === 0 && !g.lost && g.puzzle.join('') !== first, tag + ': New Challenge: a new shuffled puzzle');
      e = empties(g);
      await put(e[0], wrong(g, e[0])); await page.click('.cell[data-i="' + e[0] + '"]'); await page.keyboard.press('Backspace');
      await put(e[1], wrong(g, e[1])); await page.click('.cell[data-i="' + e[1] + '"]'); await page.keyboard.press('Backspace');
      for (const i of e) await put(i, g.solution[i]);
      await page.waitForSelector('#overlay.show', { timeout: 4000 }).catch(() => {});
      check((await page.textContent('#ov-title')) === 'Challenge won!' && (await page.textContent('#ov-text')).includes('Marked Deck is open'), tag + ': 2 mistakes, solved: Challenge won, Marked Deck is open: ' + await page.textContent('#ov-text'));
      check(!!((await link()).open || {})['dice.pact.p-marked'], tag + ': og.link.v1 open dice.pact.p-marked');
      check(await wide(), tag + ': Sudoku fits');
      await shot(page, 'after-sudoku-won-' + W);

      // 4b. Pip Rails: quests already done are told to the Passport on load (2 on Sundered Shores, 4 on Pebble Wilds)
      await go(BASE + 'games/piprails/');
      await page.evaluate(() => {
        const Q = RailsUI.R.QUESTS, rec = { shores: {}, wilds: {} };
        Q.shores.slice(0, 2).forEach((q) => { rec.shores[q.id] = '2026-12-27'; });
        Q.wilds.slice(0, 4).forEach((q) => { rec.wilds[q.id] = '2026-12-27'; });
        localStorage.setItem('og.piprails.quests.v1', JSON.stringify(rec));
      });
      await page.reload(); await sleep(600);
      const ro = (await link()).open || {};
      check(!!ro['dice.pact.p-spark'] && !!ro['bugpath.box.sparekey'], tag + ': Pip Rails quests opened Spark Well and Spare Key: ' + Object.keys(ro).join());
      await page.reload(); await sleep(300);
      check(Object.keys((await link()).rails.wilds).length === 4, tag + ': a reload tells nothing twice');

      // 5. The Passport: Linked unlocks
      await go(BASE + 'passport/');
      const pl = await page.evaluate(() => ({ n: document.querySelectorAll('#pp-links li').length, on: [...document.querySelectorAll('#pp-links li.on b')].map((b) => b.textContent) }));
      check(pl.n === 9 && pl.on.sort().join() === 'Marked Deck,Short Temper,Spare Key,Spark Well,Tally', tag + ': Passport: 9 unlocks, 3 open: ' + JSON.stringify(pl));
      check(await wide(), tag + ': Passport fits');
      await page.evaluate(() => document.getElementById('pp-links').scrollIntoView());
      await shot(page, 'after-passport-links-' + W, '#pp-links');
      await context.close();
    }
  } catch (e) {
    failures++; console.log('FAIL exception ' + (e && e.stack || e));
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(!outside.length, 'outside requests: ' + outside.length + ' ' + outside.slice(0, 3).join(' '));
  check(!errors.length, 'page errors: ' + errors.length + ' ' + errors.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'result.txt'), passes + ' pass, ' + failures + ' fail\n');
  console.log('e2e-link2: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
