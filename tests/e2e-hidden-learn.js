// Browser test for Hidden Sums: Learn to play (games/hidden/hidden-learn*.js). Dev-only, not shipped.
// First-open offer, the guided lesson finished by tapping the ringed keys, Skip, replay from How to play and More,
// no stats or save written, 390 and 320 wide, dark mode, reduced motion, no console errors, no outside requests.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-hidden-learn.js [shotDir]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const L = require('../games/hidden/hidden-learn-steps.js');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[2] || path.join(ROOT, 'tests', 'out-hidden-learn');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const GAME = BASE + 'games/hidden/';
let failures = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The bubble, the ring and the lesson state, as the page sees them.
const look = () => {
  const r = (el) => { if (!el || el.hidden) return null; const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const bub = document.getElementById('learn-bubble'), ring = document.querySelector('.learn-ring');
  const S = window.HiddenUI.state();
  const skip = document.getElementById('learn-skip');
  return { bub: r(bub), ring: r(ring), count: bub && document.getElementById('learn-count').textContent, say: bub && document.getElementById('learn-say').textContent,
    skip: r(skip), lesson: !!(S && S.lesson), mode: S && S.mode, code: S && S.code, vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth,
    still: !!ring && (ring.classList.contains('still') || getComputedStyle(ring).animationName === 'none'),
    bg: bub && getComputedStyle(bub).backgroundColor };
};
const overlap = (a, b) => !!(a && b) && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

async function context(browser, o) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 664 }, hasTouch: true, serviceWorkers: 'block' }, o || {}));
  // the offer is off for navigator.webdriver (other suites); this suite is a real first open
  await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); window.confirm = () => true; });
  return ctx;
}
async function page(ctx, errors, outside, tag) {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(tag + ': ' + e));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ': ' + m.text()); });
  p.on('request', (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(u)) outside.push(u); });
  return p;
}

// Play the lesson from where it is to "You're ready!", tapping the ringed target each step.
async function playLesson(p, tag, shots) {
  for (let i = 0; i < L.STEPS.length; i++) {
    const s = L.STEPS[i];
    await p.waitForFunction((c) => document.getElementById('learn-count').textContent === c, L.count(i), { timeout: 4000 });
    await sleep(80);
    const k = await p.evaluate(look);
    check(k.bub && k.bub.t >= 0 && k.bub.b <= k.vh + 1 && k.bub.l >= 0 && k.bub.r <= k.vw + 1, `${tag} step ${i + 1}: bubble on screen`);
    check(k.say === s.say, `${tag} step ${i + 1}: says "${s.say}"`);
    check(k.ring && !overlap(k.bub, k.ring), `${tag} step ${i + 1}: the bubble never covers the ring`);
    check(k.skip && k.skip.h >= 44, `${tag} step ${i + 1}: Skip is 44 px+ (${k.skip && k.skip.h})`);
    check(k.lesson && k.mode === s.mode, `${tag} step ${i + 1}: on the ${s.mode} lesson sum`);
    if (shots && i === 2) await p.screenshot({ path: path.join(SHOTS, shots + '-step.png') });
    if (s.next) { await p.click('#learn-next'); continue; }
    if (i === 1) {   // a wrong digit first: a kind nudge, the box stays the lesson's
      await p.click(`#pad [data-d="${(s.v + 1) % 10}"]`);
      const w = await p.evaluate(look);
      check(/Not quite/.test(w.say) && w.count === L.count(i), `${tag}: a wrong digit gets "${w.say}" and the step waits`);
    }
    const ring = k.ring;
    await p.mouse.click((ring.l + ring.r) / 2, (ring.t + ring.b) / 2);   // the tap goes through the ring to the key
  }
  await p.waitForFunction(() => /ready/.test(document.getElementById('learn-say').textContent), null, { timeout: 4000 });
  const e = await p.evaluate(look);
  check(e.bub && e.bub.t >= 0 && e.bub.b <= e.vh + 1 && /You.re ready!/.test(e.say) && !e.ring, `${tag}: the end says "You're ready!" with Play`);
  if (shots) await p.screenshot({ path: path.join(SHOTS, shots + '-ready.png') });
}
const stats = (p) => p.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games ? Object.keys(a.games).filter((k) => /^hidden/.test(k)) : []; });
const saved = (p, m) => p.evaluate((m) => { const s = JSON.parse(localStorage.getItem('og.hidden.' + m + '.v1') || 'null'); return s && s.code + ' ' + JSON.stringify(s.grid) + ' ' + !!s.lesson; }, m);

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);
  const errors = [], outside = [];
  try {
    // ---- 390 light: offer, the whole lesson, Play ----
    {
      const ctx = await context(browser);
      const p = await page(ctx, errors, outside, '390');
      await p.goto(GAME);
      await p.waitForSelector('#learn-offer.show', { timeout: 5000 }).catch(() => {});
      check(await p.isVisible('#learn-offer.show'), '390: first open shows "New here? Learn in 1 minute."');
      check(/Learn in 1 minute/.test(await p.textContent('#learn-offer')), '390: the offer says Learn in 1 minute');
      await p.screenshot({ path: path.join(SHOTS, 'hidden-offer.png') });
      const before = { D: await saved(p, 'D'), M: await saved(p, 'M') };
      await p.click('#learn-yes');
      check(!(await p.isVisible('#learn-offer.show')), '390: Show me closes the offer');
      await playLesson(p, '390', 'hidden');
      check((await stats(p)).length === 0, '390: the lesson writes no stats');
      check(await saved(p, 'D') === before.D && await saved(p, 'M') === before.M, '390: the normal saves keep their puzzle and boxes (never the lesson)');
      await p.click('#learn-play');
      let k = await p.evaluate(look);
      check(!k.bub && !k.lesson && /^D1-/.test(k.code), `390: Play leaves a normal game (${k.code})`);
      check(await p.evaluate(() => localStorage.getItem('og.hidden.learn.v1')) === '1', '390: finishing marks it seen');
      await p.reload();
      await sleep(400);
      check(!(await p.isVisible('#learn-offer.show')), '390: no offer once seen');
      // replay from How to play, then Skip
      await p.click('#howto summary');
      await p.click('#learn-how');
      k = await p.evaluate(look);
      check(k.bub && k.count === L.count(0) && k.lesson, '390: How to play > Learn to play starts the lesson');
      await p.click('#learn-next');
      await p.click('#learn-skip');
      k = await p.evaluate(look);
      check(!k.bub && !k.lesson && /^D1-/.test(k.code), '390: Skip ends it and leaves a normal game');
      // replay from More
      await p.click('#learn-more');
      k = await p.evaluate(look);
      check(k.bub && k.count === L.count(0) && k.lesson, '390: More > Learn to play starts the lesson');
      // New during the lesson leaves it with no lost game
      await p.click('#new');
      await sleep(200);
      k = await p.evaluate(look);
      check(!k.bub && !k.lesson, '390: New during the lesson ends the lesson');
      check((await stats(p)).length === 0, '390: still no stats');
      await ctx.close();
    }
    // ---- Skip on the offer; no offer while a game is under way ----
    {
      const ctx = await context(browser);
      const p = await page(ctx, errors, outside, 'skip');
      await p.goto(GAME);
      await p.waitForSelector('#learn-offer.show');
      await p.click('#learn-no');
      check(!(await p.isVisible('#learn-offer.show')) && await p.evaluate(() => localStorage.getItem('og.hidden.learn.v1')) === '1', 'offer Skip closes it and marks it seen');
      await p.evaluate(() => localStorage.removeItem('og.hidden.learn.v1'));
      const box = await p.evaluate(() => document.querySelector('#sheet .box').dataset.key);
      await p.click(`.box[data-key="${box}"]`);
      await p.click('#pad [data-d="1"]');
      await p.reload();
      await sleep(400);
      check(!(await p.isVisible('#learn-offer.show')), 'no offer while a saved game is under way');
      // a lesson started over a game under way leaves that game as it was
      const was = await p.evaluate(() => { const s = window.HiddenUI.state(); return s.code + ' ' + JSON.stringify(s.grid); });
      await p.click('#learn-more');
      await p.click('#learn-next');
      await p.click('#learn-skip');
      const now = await p.evaluate(() => { const s = window.HiddenUI.state(); return s.code + ' ' + JSON.stringify(s.grid); });
      check(was === now, 'Skip brings back the game that was under way, as it was');
      await ctx.close();
    }
    // ---- 320 x 568: the whole lesson ----
    {
      const ctx = await context(browser, { viewport: { width: 320, height: 568 } });
      const p = await page(ctx, errors, outside, '320');
      await p.goto(GAME);
      await p.waitForSelector('#learn-offer.show');
      await p.click('#learn-yes');
      await playLesson(p, '320');
      const k = await p.evaluate(look);
      check(k.sw <= k.vw, `320: no sideways scroll (${k.sw})`);
      await ctx.close();
    }
    // ---- iPad ----
    {
      const ctx = await context(browser, { viewport: { width: 820, height: 1180 } });
      const p = await page(ctx, errors, outside, 'ipad');
      await p.goto(GAME);
      await p.waitForSelector('#learn-offer.show');
      await p.click('#learn-yes');
      await playLesson(p, 'ipad');
      await ctx.close();
    }
    // ---- dark, reduced motion: still ring, dark bubble ----
    {
      const ctx = await context(browser, { colorScheme: 'dark', reducedMotion: 'reduce' });
      const p = await page(ctx, errors, outside, 'dark');
      await p.goto(GAME);
      await p.waitForSelector('#learn-offer.show');
      await p.click('#learn-yes');
      await p.click('#learn-next');
      await sleep(100);
      const k = await p.evaluate(look);
      const lum = (c) => { const m = c.match(/\d+/g).map(Number); return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; };
      check(lum(k.bg) < 0.4, `dark: the bubble is dark (${k.bg})`);
      check(k.still, 'reduced motion: the ring is still');
      await p.screenshot({ path: path.join(SHOTS, 'hidden-dark.png') });
      await ctx.close();
    }
    // ---- Effects off: still ring ----
    {
      const ctx = await context(browser);
      const p = await page(ctx, errors, outside, 'fxoff');
      await p.goto(GAME);
      await p.evaluate(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })));
      await p.reload();
      await p.waitForSelector('#learn-offer.show');
      await p.click('#learn-yes');
      check((await p.evaluate(look)).still, 'Effects off: the ring is still');
      await ctx.close();
    }
  } catch (e) { check(false, 'run: ' + (e && e.stack || e)); }
  check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(outside.length === 0, 'no request off 127.0.0.1' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  await browser.close();
  srv.kill();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
})();
