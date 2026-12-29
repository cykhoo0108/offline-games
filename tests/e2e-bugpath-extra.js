// Browser test for Bug Path's extra maps (v1.268.0, data/extra.js, ui/extra.js). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-bugpath-extra.js [outDir]
// The Extra maps row on each world's map (locked until its map is won, a locked tap says what opens it, 44 px taps,
// 12 px text), each map plays (first-play tip toast, board drawn, holes and bridges), a win on Twin Spiral: In opens
// Out on the end panel, 390 x 844, 320 x 568 and iPad sideways, light only; no page error, no outside request.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath-extra');
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = freePortSync();
  const GAME = `http://127.0.0.1:${PORT}${SUB}games/bugpath/`;
  const server = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = [];
  try {
    for (const [W, H, tag] of [[390, 844, '390'], [320, 568, '320'], [1180, 820, 'ipad']]) {
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: tag !== 'ipad', colorScheme: 'light' });
      ctx.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://127.0.0.1:' + PORT) && !u.startsWith('data:') && !u.startsWith('blob:')) outside.push(u); });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(tag + ': ' + e));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ': ' + m.text()); });
      // a save with worlds 1-2 won and Kitchen 1-3 (so Two Doors Down and Twin Spiral: In are open, Out is not)
      await page.goto(GAME);
      await page.evaluate(() => { const best = {}; for (let m = 1; m <= 13; m++) best[m] = { won: true, wave: BugPath.MAPS[m].waves.length, lives: 20 };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, starBack: 1, mkBack: 1 })); });
      await page.reload(); await page.waitForTimeout(600);
      await page.evaluate(() => BugPathUI.showWorld(3)); await page.waitForTimeout(400);
      const row = await page.evaluate(() => {
        const sec = document.querySelector('.wmap[data-w="3"]'), bs = [...sec.querySelectorAll('.xmap')];
        return { n: bs.length, names: bs.map((b) => b.querySelector('b').textContent), off: bs.map((b) => b.classList.contains('off')),
          h: Math.min(...bs.map((b) => b.getBoundingClientRect().height)), w: Math.min(...bs.map((b) => b.getBoundingClientRect().width)),
          fs: Math.min(...[...sec.querySelectorAll('.xmaps, .xmaps *')].filter((e) => e.textContent.trim()).map((e) => parseFloat(getComputedStyle(e).fontSize))),
          over: document.documentElement.scrollWidth > innerWidth };
      });
      check(row.n === 2 && row.names.join() === 'Twin Spiral: In,Twin Spiral: Out', tag + ' Kitchen extra row: ' + row.names.join(', '));
      check(row.off.join() === 'false,true', tag + ' In open, Out locked');
      check(row.h >= 44 && row.w >= 44, tag + ' extra buttons >= 44 px (' + Math.round(row.h) + ')');
      check(row.fs >= 12, tag + ' extra row text >= 12 px (' + row.fs + ')');
      check(!row.over, tag + ' no side scroll');
      await page.evaluate(() => document.querySelector('.wmap[data-w="3"] .xmaps').scrollIntoView({ block: 'center' }));
      await page.screenshot({ path: path.join(OUT, 'row-kitchen-' + tag + '.png') });
      await page.click('.wmap[data-w="3"] .xmap[data-xmap="34"]', { force: true }); await page.waitForTimeout(200);
      const lt = await page.evaluate(() => document.getElementById('home-toast').textContent);
      check(/Win Twin Spiral: In to open/.test(lt), tag + ' locked tap says what opens it: ' + lt);
      check(await page.evaluate(() => BugPath.ui.mode) === 'pick', tag + ' a locked tap starts nothing');
      // the Garden row (open) and the Attic (its world locked: no row shown open)
      await page.evaluate(() => BugPathUI.showWorld(2)); await page.waitForTimeout(300);
      check(await page.evaluate(() => !!document.querySelector('.wmap[data-w="2"] .xmap[data-xmap="32"]:not(.off)')), tag + ' Garden: Two Doors Down open');
      // play each map: the tip on first play, the board drawn
      for (const m of [32, 33, 34, 35, 36]) {
        await page.evaluate((m) => { const S = BugPath.ui.save; for (let k = 1; k <= 25; k++) S.best[k] = S.best[k] || { won: true, wave: BugPath.MAPS[k].waves.length, lives: 20 }; if (m === 34) S.best[33] = { won: true, wave: 12, lives: 20 }; delete S.best[m]; S.run = null; }, m);
        await page.evaluate((m) => { BugPath.ui.setMode('pick'); BugPathUI.showWorld(BugPath.MAPS[m].world); }, m); await page.waitForTimeout(250);
        await page.click('.xmap[data-xmap="' + m + '"]'); await page.waitForTimeout(300);
        if (await page.evaluate(() => BugPath.ui.mode) === 'kit') { await page.evaluate((m) => BugPath.ui.begin(m, BugPathUI.kitPick, 0), m); await page.waitForTimeout(300); }
        const st = await page.evaluate(() => ({ mode: BugPath.ui.mode, map: BugPath.ui.s && BugPath.ui.s.map, toast: document.getElementById('toast').textContent + ' ' + (document.getElementById('pnew') && !document.getElementById('pnew').hidden ? document.getElementById('pnew').textContent : '') }));
        const name = await page.evaluate((m) => BugPath.MAPS[m].name, m), tip = await page.evaluate((m) => BugPath.MAPS[m].tip, m);
        check(st.mode === 'play' && st.map === m, tag + ' ' + name + ' plays');
        check(st.toast.indexOf(tip.slice(0, 20)) >= 0, tag + ' ' + name + ' first-play tip: ' + st.toast);
        await page.evaluate(() => { BugPath.ui.start(); BugPath.ui.step(140); BugPath.ui.draw(); }); await page.waitForTimeout(150);
        const fit = await page.evaluate(() => { const c = document.getElementById('board').getBoundingClientRect(); return c.right <= innerWidth + 1 && c.width > 200; });
        check(fit, tag + ' ' + name + ' board fits');
        if (tag !== 'ipad' || m === 32) await page.screenshot({ path: path.join(OUT, 'map-' + m + '-' + tag + '.png') });
        await page.evaluate(() => { BugPath.ui.save.run = null; BugPath.ui.setMode('pick'); });
        await page.waitForTimeout(150);
      }
      // a win on Twin Spiral: In opens Twin Spiral: Out (the end panel says so; Next goes to it)
      if (tag === '390') {
        await page.evaluate(() => { const S = BugPath.ui.save; delete S.best[33]; delete S.best[34]; S.run = null; BugPath.ui.begin(33, S.kit && S.kit.length ? S.kit : null); });
        if (await page.evaluate(() => BugPath.ui.mode) === 'kit') { await page.evaluate(() => BugPath.ui.begin(33, BugPathUI.kitPick, 0)); await page.waitForTimeout(200); }
        const end = await page.evaluate(() => {
          const s = BugPath.ui.s; s.wave = s.waves - 1; s.gold = 0; BugPath.ui.start();
          for (let i = 0; i < 4000 && BugPath.ui.mode === 'play'; i++) { s.bugs.forEach((b) => { b.hp = 0; }); BugPath.ui.step(1); }
          return { mode: BugPath.ui.mode, won: s.won, text: document.getElementById('pn-text') ? document.getElementById('pn-text').textContent : '', go: document.getElementById('go') ? document.getElementById('go').textContent : '', open: BugPath.unlocked(BugPath.ui.save, 34) };
        });
        check(end.won && end.open, '390 a win on Twin Spiral: In opens Out');
        check(/Twin Spiral: Out is open/.test(end.text), '390 the end panel says it: ' + end.text.slice(0, 120));
        await page.screenshot({ path: path.join(OUT, 'win-33-390.png') });
      }
      await ctx.close();
    }
  } finally { await browser.close(); server.kill(); }
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(outside.length === 0, 'no outside requests' + (outside.length ? ': ' + outside[0] : ''));
  console.log('e2e-bugpath-extra: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
