// Browser test for Pip Hatchery "Learn to play" (one guided solo round). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-piphatchery-learn.js [shotDir]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const L = require('../games/piphatchery/logic/learn.js');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-piphatchery-learn');
const PORT = freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/piphatchery/';
const KEY = 'og.piphatchery.v1';

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = [];
  async function open(opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: 390, height: 664 }, hasTouch: true, reducedMotion: 'reduce' }, opts || {}));
    context.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:' + PORT + '/') && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    return { context, page };
  }
  const ls = (page, k) => page.evaluate((key) => localStorage.getItem(key), k);
  const box = (page, s) => page.$eval(s, (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; });
  const meet = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

  // Play the guide to the end by tapping each ringed target. Checks the bubble on every act.
  async function guide(page, tag, shots) {
    const vw = page.viewportSize();
    let okLayout = true, okWords = true, why = '';
    for (let i = 0; i < L.FLAT.length; i++) {
      const f = L.FLAT[i];
      await page.waitForFunction((n) => HatchLearnUI.act === n && !document.getElementById('lr-bub').hidden, i, { timeout: 8000 });
      await page.waitForTimeout(80);
      const n = await page.textContent('#lr-n'), t = await page.textContent('#lr-t');
      if (n !== 'Step ' + (f.step + 1) + ' of ' + L.STEPS.length || t !== f.act.text) { okWords = false; why += ' [' + i + '] ' + n + '/' + t; }
      const b = await box(page, '#lr-bub'), r = await box(page, '#lr-ring'), k = await box(page, '#lr-skip'), tg = await box(page, '#v-play ' + f.act.ring);
      const vis = { next: await page.isVisible('#lr-next'), play: await page.isVisible('#lr-play'), ring: await page.isVisible('#lr-ring') };
      const inView = tg.t >= 0 && tg.b <= vw.height + 0.5 && tg.l >= 0 && tg.r <= vw.width + 0.5;
      if (meet(b, r) || b.l < 0 || b.r > vw.width + 0.5 || b.t < 0 || b.b > vw.height + 0.5 || k.h < 44 || !vis.ring || !inView ||
        vis.next !== !f.act.done || vis.play) {
        okLayout = false; why += ' [' + i + '] bub ' + JSON.stringify(b) + ' ring ' + JSON.stringify(r) + ' target ' + JSON.stringify(tg) + ' ' + JSON.stringify(vis);
      }
      if (shots && i === 6) await page.screenshot({ path: path.join(OUT, 'piphatchery-step.png') });
      if (!f.act.done) await page.click('#lr-next');
      else await page.click('#v-play ' + f.act.ring);
    }
    check(okWords, tag + ': every bubble shows "Step N of ' + L.STEPS.length + '" and its words' + why);
    check(okLayout, tag + ': the target is on screen and ringed, the bubble never covers it, Skip is 44 px+' + (okLayout ? '' : why));
    await page.waitForSelector('#lr-bub.end:not([hidden])');
    check(/You.re ready!/.test(await page.textContent('#lr-t')) && await page.isVisible('#lr-play') && !(await page.isVisible('#lr-skip')) && !(await page.isVisible('#lr-next')), tag + ': the end says You\u2019re ready! with Play');
    const g = await page.evaluate(() => ({ r: HatchUI.G.r, n: HatchUI.G.sheets[0].bz.mossmoo.n, learn: HatchUI.G.learn }));
    check(g.r === 1 && g.n === 1 && g.learn, tag + ': the guided round ended with one beast hatched');
  }

  // ---- 1. first open: the offer, the whole guide, nothing saved or counted ----
  {
    const { context, page } = await open();
    await page.goto(GAME);
    await page.waitForSelector('#lr-offer.show');
    check(/New here\?/.test(await page.textContent('#lr-offer')) && /Learn in 1 minute/.test(await page.textContent('#lr-offer')), 'first open: "New here? Learn in 1 minute." offer');
    await page.screenshot({ path: path.join(OUT, 'piphatchery-offer.png') });
    const stats0 = await ls(page, 'og.stats.v1'), set0 = await ls(page, 'og.piphatchery.settings.v1');
    await page.click('#lr-yes');
    await page.waitForSelector('#lr-bub:not([hidden])');
    check(await page.evaluate(() => HatchUI.learn === true && HatchUI.view === 'v-play' && HatchUI.G.phase === 'draft'), 'Show me: the guided round starts on the draft');
    // A tap off the ring does nothing.
    await page.click('#tab-park');
    check(await page.evaluate(() => HatchUI.pane === 0) && /ring/.test(await page.textContent('#toast')), 'a tap off the ring: nothing moves, a kind hint');
    check(await page.$eval('#lr-ring', (e) => !e.classList.contains('pulse') && getComputedStyle(e).animationName === 'none'), 'reduced motion: a still ring');
    await guide(page, '390', true);
    await page.screenshot({ path: path.join(OUT, 'piphatchery-ready.png') });
    check(await ls(page, KEY) === null, 'guided round: no saved game written');
    check(await ls(page, 'og.stats.v1') === stats0 && await ls(page, 'og.piphatchery.settings.v1') === set0, 'guided round: no stats, no settings (the first real game stays the starter park)');
    check(await ls(page, 'og.piphatchery.best.v1') === null, 'guided round: no best score');
    await page.click('#lr-play');
    await page.waitForSelector('#v-setup:not([hidden])');
    check(await page.isHidden('#lr-bub') && await page.isHidden('#lr-ring') && await page.evaluate(() => !HatchUI.learn && !HatchUI.G), 'Play: the guide is gone, a new game\u2019s setup opens');
    check(await ls(page, 'og.piphatchery.learn.v1') === '1', 'finish: marked seen');
    // Start that real game, to replay over it.
    await page.click('[data-mode="solo"]');
    await page.click('#b-start');
    for (let i = 0; i < 3; i++) await page.click('#goals [data-goal] >> nth=' + i);
    await page.click('#b-goals');
    await page.waitForSelector('#v-play:not([hidden])');
    const code = JSON.parse(await ls(page, KEY)).G.code;
    check(!!code, 'Play: a normal game starts and saves (' + code + ')');
    // ---- 2. replay from the menu, then Skip: back to the same game ----
    await page.click('#b-menu');
    await page.click('#m-learn');
    await page.waitForFunction((c) => HatchLearnUI.on && HatchLearnUI.act === 0 && HatchUI.G && HatchUI.G.code === c && /Step 1 of/.test(document.getElementById('lr-n').textContent), L.CODE);
    check(await page.textContent('#lr-n') === 'Step 1 of ' + L.STEPS.length && await page.evaluate(() => HatchUI.G.code) === L.CODE, 'Menu > Learn to play: the guide starts again');
    await page.click('#v-play ' + L.FLAT[0].act.ring);
    check(JSON.parse(await ls(page, KEY)).G.code === code, 'during the guide the real save is untouched');
    await page.click('#lr-skip');
    await page.waitForFunction(() => !HatchLearnUI.on);
    check(await page.evaluate(() => !HatchUI.learn && HatchUI.G && HatchUI.G.code) === code && await page.isVisible('#v-play') && await page.isHidden('#lr-bub'), 'Skip: your own game is back');
    // ---- 2b. the header's Back during the guide: leaves it, home with Continue ----
    await page.click('#b-menu');
    await page.click('#m-learn');
    await page.waitForFunction(() => HatchLearnUI.on);
    await page.click('[data-exit]');
    await page.waitForSelector('#v-home:not([hidden])');
    check(await page.evaluate(() => !HatchLearnUI.on && !HatchUI.learn && HatchUI.G.code) === code && await page.isHidden('#lr-bub') && await page.isVisible('#b-cont'), 'Back during the guide: home, your game under Continue');
    await page.click('#b-cont');
    await page.waitForSelector('#v-play:not([hidden])');
    // ---- 3. replay from How to play ----
    await page.click('#b-menu');
    await page.click('#m-how');
    await page.click('#how-learn');
    await page.waitForFunction((c) => HatchLearnUI.on && HatchLearnUI.act === 0 && HatchUI.G && HatchUI.G.code === c && /Step 1 of/.test(document.getElementById('lr-n').textContent), L.CODE);
    check(true, 'How to play > Learn to play: the guide starts');
    await page.click('#lr-skip');
    await page.waitForFunction(() => !HatchLearnUI.on);
    check(await page.evaluate(() => HatchUI.G && HatchUI.G.code) === code, 'Skip again: your game is back');
    await page.reload();
    await page.waitForSelector('#v-home:not([hidden])');
    await page.waitForTimeout(200);
    check(!(await page.isVisible('#lr-offer.show')) && await page.isVisible('#b-cont'), 'seen: no offer on the next open; Continue is there');
    check(await ls(page, 'og.stats.v1') === stats0, 'still no stats');
    await context.close();
  }

  // ---- 4. Skip on the offer; no offer over a saved game ----
  {
    const { context, page } = await open();
    await page.goto(GAME);
    await page.waitForSelector('#lr-offer.show');
    await page.click('#lr-no');
    check(!(await page.isVisible('#lr-offer.show')) && await page.isVisible('#v-home') && await ls(page, 'og.piphatchery.learn.v1') === '1', 'Skip on the offer: home, marked seen');
    await page.click('#b-new');
    await page.click('[data-mode="solo"]');
    await page.click('#b-start');
    for (let i = 0; i < 3; i++) await page.click('#goals [data-goal] >> nth=' + i);
    await page.click('#b-goals');
    await page.waitForSelector('#v-play:not([hidden])');
    check(await page.evaluate(() => HatchUI.G.starter), 'Skip: the first real game is still the starter park');
    await page.evaluate(() => localStorage.removeItem('og.piphatchery.learn.v1'));
    await page.reload();
    await page.waitForSelector('#v-home:not([hidden])');
    await page.waitForTimeout(200);
    check(!(await page.isVisible('#lr-offer.show')), 'a saved game in progress: no offer');
    await context.close();
  }

  // ---- 5. 320 x 568, effects on: the whole guide fits; Skip mid-way leaves home ----
  {
    const { context, page } = await open({ viewport: { width: 320, height: 568 }, reducedMotion: 'no-preference' });
    await page.goto(GAME);
    await page.waitForSelector('#lr-offer.show');
    await page.click('#lr-yes');
    await page.waitForSelector('#lr-bub:not([hidden])');
    check(await page.$eval('#lr-ring', (e) => e.classList.contains('pulse')), 'effects on: the ring pulses softly');
    await guide(page, '320', false);
    await page.screenshot({ path: path.join(OUT, 'piphatchery-ready-320.png') });
    check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '320: no sideways scroll');
    await page.click('#lr-play');
    await page.waitForSelector('#v-setup:not([hidden])');
    check(await ls(page, KEY) === null, '320: nothing saved');
    await context.close();
  }

  // ---- 6. iPad ----
  {
    const { context, page } = await open({ viewport: { width: 820, height: 1180 } });
    await page.goto(GAME);
    await page.waitForSelector('#lr-offer.show');
    await page.click('#lr-yes');
    await guide(page, 'iPad', false);
    await context.close();
  }

  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(outside.length === 0, 'no request off 127.0.0.1' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
