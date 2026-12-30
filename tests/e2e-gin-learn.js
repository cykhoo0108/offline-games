// Browser test for Gin Rummy "Learn to play" (the guided first hand). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-gin-learn.js [shotDir]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const L = require('../games/gin/gin-learn.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-gin-learn');
const SUB = '/' + path.basename(ROOT) + '/';
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/gin/';

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }
const SEL = { stock: '#stock', pile: '#pile', knock: '#knock', hand: '#hand' };
const sel = (r) => SEL[r] || `#hand .gc[data-c="${r}"]`;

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
  const step = (page) => page.evaluate(() => GinLearnUI.step);

  // Play the guide to the end by tapping each ringed target. Checks the bubble on every step.
  async function guide(page, tag, shots) {
    const vw = page.viewportSize();
    let okLayout = true, okWords = true, why = '';
    for (let i = 0; i < L.STEPS.length; i++) {
      await page.waitForFunction((n) => GinLearnUI.step === n && !document.getElementById('lr-bub').hidden, i, { timeout: 8000 });
      const s = L.STEPS[i];
      const n = await page.textContent('#lr-n'), t = await page.textContent('#lr-t');
      if (n !== 'Step ' + (i + 1) + ' of ' + L.STEPS.length || t !== s.text) { okWords = false; why += ' ' + s.id + ':' + n + '/' + t; }
      await page.waitForTimeout(60);
      const b = await box(page, '#lr-bub'), r = await box(page, '#lr-ring'), k = await box(page, '#lr-skip');
      if (meet(b, r) || b.l < 0 || b.r > vw.width + 0.5 || b.t < 0 || b.b > vw.height + 0.5 || k.h < 44 || await page.isHidden('#lr-skip')) {
        okLayout = false; why += ' ' + s.id + ' bub ' + JSON.stringify(b) + ' ring ' + JSON.stringify(r) + ' skip ' + k.h;
      }
      const vis = { next: await page.isVisible('#lr-next'), play: await page.isVisible('#lr-play') };
      if (vis.next !== !!s.info || vis.play) { okLayout = false; why += ' ' + s.id + ' buttons ' + JSON.stringify(vis); }
      if (shots && s.id === 'pick') await page.screenshot({ path: path.join(OUT, 'gin-step.png') });
      if (s.info) {
        await page.waitForSelector('#lr-next:not([disabled])', { timeout: 10000 });
        await page.click('#lr-next');
      } else await page.click(sel(s.ring));
    }
    check(okWords, tag + ': every bubble shows "Step N of ' + L.STEPS.length + '" and its words' + why);
    check(okLayout, tag + ': the bubble stays on screen, never covers its ring, Skip is 44 px+' + (okLayout ? '' : why));
    await page.waitForSelector('#lr-bub.end:not([hidden])');
    await page.waitForSelector('#end.show');
    check(/You.re ready!/.test(await page.textContent('#lr-t')) && await page.isVisible('#lr-play') && !(await page.isVisible('#lr-next')) && !(await page.isVisible('#lr-skip')) && !(await page.isVisible('#end-close')), tag + ': the end says You\u2019re ready! with Play');
    const end = await page.evaluate(() => GinUI.H.end);
    check(end && end.knocker === 0 && end.winner === 0, tag + ': the guided hand ends in your knock (' + (end && end.pts) + ' points)');
    const eb = await box(page, '#lr-bub'), pb = await box(page, '#end-next');
    check(!meet(eb, pb), tag + ': the end bubble does not cover the Play button of the score panel');
  }

  // ---- 1. first open: the offer, the whole guide, nothing counted ----
  {
    const { context, page } = await open();
    await page.goto(GAME);
    await page.waitForSelector('#lr-offer.show');
    check(/New here\?/.test(await page.textContent('#lr-offer')) && /Learn in 1 minute/.test(await page.textContent('#lr-offer')), 'first open: "New here? Learn in 1 minute." offer');
    check(!(await page.isVisible('#setup.show')), 'first open: the New game box waits behind the offer');
    await page.screenshot({ path: path.join(OUT, 'gin-offer.png') });
    const stats0 = await ls(page, 'og.stats.v1');
    await page.click('#lr-yes');
    await page.waitForSelector('#lr-bub:not([hidden])');
    check(await page.evaluate(() => GinUI.S.learn === true && GinUI.H.turn === 0), 'Show me: the guided hand starts, you go first');
    // A tap off the ring does nothing.
    await page.click('#pile');
    check(await page.evaluate(() => GinUI.H.moves.length === 0) && /ring/.test(await page.textContent('#status')), 'a tap off the ring: no move, a kind hint');
    check(await page.$eval('#lr-ring', (e) => !e.classList.contains('pulse') && getComputedStyle(e).animationName === 'none'), 'reduced motion: a still ring');
    await guide(page, '390', true);
    await page.waitForFunction(() => !document.getElementById('status').textContent, null, { timeout: 5000 });
    await page.screenshot({ path: path.join(OUT, 'gin-ready.png') });
    check(await ls(page, 'og.gin.v1') === null, 'guided hand: no normal save written');
    check(await ls(page, 'og.stats.v1') === stats0, 'guided hand: no stats written');
    // Play: a normal new game.
    await page.click('#lr-play');
    await page.waitForFunction(() => !GinUI.S.learn && GinUI.S.started);
    check(await page.isHidden('#lr-bub') && await page.isHidden('#lr-ring') && !(await page.isVisible('#end.show')), 'Play: the guide is gone');
    const sv = JSON.parse(await ls(page, 'og.gin.v1'));
    check(sv && sv.hands.length === 1 && !sv.learn, 'Play: a normal new game starts and is saved');
    check(await ls(page, 'og.gin.learn.v1') === '1', 'finish: marked seen');
    check(await ls(page, 'og.stats.v1') === stats0, 'Play: still no stats');
    // ---- 2. replay from How to play, then Skip: back to the same game ----
    const seed = sv.hands[0].seed;
    await page.click('.howto summary');
    await page.click('.howto [data-learn]');
    await page.waitForFunction(() => GinUI.S.learn && GinLearnUI.step === 0);
    check(await page.textContent('#lr-n') === 'Step 1 of ' + L.STEPS.length, 'How to play > Learn to play: the guide starts again');
    await page.click('#stock');
    await page.click('#lr-skip');
    await page.waitForFunction(() => !GinUI.S.learn);
    const back = await page.evaluate(() => ({ seed: GinUI.S.hands[0].seed, n: GinUI.H.moves.length }));
    check(back.seed === seed && await page.isHidden('#lr-bub'), 'Skip: your own game is back, as it was');
    check(JSON.parse(await ls(page, 'og.gin.v1')).hands[0].seed === seed, 'Skip: the normal save is untouched');
    await page.reload();
    await page.waitForSelector('#hand .gc');
    check(!(await page.isVisible('#lr-offer.show')), 'seen: no offer on the next open');
    await context.close();
  }

  // ---- 3. Skip right away: a normal first visit; no offer over a saved game ----
  {
    const { context, page } = await open();
    await page.goto(GAME);
    await page.waitForSelector('#lr-offer.show');
    await page.click('#lr-yes');
    await page.waitForSelector('#lr-bub:not([hidden])');
    await page.click('#lr-skip');
    await page.waitForSelector('#setup.show');
    check(await page.evaluate(() => !GinUI.S.learn) && await ls(page, 'og.gin.learn.v1') === '1', 'Skip on step 1: the New game box, marked seen');
    await page.click('#su-go');
    await page.waitForFunction(() => GinUI.S.started && !GinUI.S.learn);
    check(await ls(page, 'og.gin.v1') !== null, 'Skip: then a normal game plays and saves');
    await page.evaluate(() => localStorage.removeItem('og.gin.learn.v1'));
    await page.reload();
    await page.waitForSelector('#hand .gc');
    await page.waitForTimeout(200);
    check(!(await page.isVisible('#lr-offer.show')), 'a saved game in progress: no offer');
    await context.close();
  }

  // ---- 4. 320 x 568, dark, effects on: the whole guide fits ----
  {
    const { context, page } = await open({ viewport: { width: 320, height: 568 }, colorScheme: 'dark', reducedMotion: 'no-preference' });
    await page.goto(GAME);
    await page.waitForSelector('#lr-offer.show');
    await page.click('#lr-yes');
    await page.waitForSelector('#lr-bub:not([hidden])');
    check(await page.$eval('#lr-ring', (e) => e.classList.contains('pulse')), 'effects on: the ring pulses softly');
    const dark = await page.evaluate(() => ({ t: document.documentElement.dataset.theme, bg: getComputedStyle(document.getElementById('lr-bub')).backgroundColor }));
    check(dark.t === 'dark' && dark.bg !== 'rgb(248, 248, 246)', 'dark: the bubble follows the theme (' + dark.bg + ')');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, 'gin-dark-320.png') });
    await guide(page, '320', false);
    await page.click('#lr-play');
    await page.waitForFunction(() => !GinUI.S.learn && GinUI.S.started);
    check(true, '320: Play starts a game');
    const wide = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    check(wide, '320: no sideways scroll');
    await context.close();
  }

  // ---- 5. iPad ----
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
