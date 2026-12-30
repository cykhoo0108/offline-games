// Browser test for Pip Defenders "Learn to play" and DEF-2 (14 px text floor): the first-open offer, the guided
// first turn played by tapping the ring, Skip, replay from How to play and the menu, no save or stats,
// 320 / 390 / iPad, dark, reduced motion. Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipdefenders-learn.js [shotDir]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const L = require('../games/pipdefenders/learn.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipdefenders-learn');
const PORT = freePortSync();
const ORIGIN = `http://127.0.0.1:${PORT}`;
const GAME = ORIGIN + '/' + path.basename(ROOT) + '/games/pipdefenders/';

let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = new Set();
  const open = async (o) => {
    const cx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' }, o || {}));
    await cx.route((u) => !u.href.startsWith(ORIGIN + '/') && !/^(data|blob):/.test(u.protocol), (r) => { outside.add(r.request().url()); return r.abort(); });
    const p = await cx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('dialog', (d) => d.accept());
    await p.goto(GAME); await p.waitForSelector('#v-home:not([hidden])');
    await p.waitForTimeout(150);
    return { cx, p };
  };
  const ls = (p, k) => p.evaluate((key) => localStorage.getItem(key), k);
  const statsOf = (p) => p.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games && a.games.pipdefenders || null; });
  const saved = (p) => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('og.pipdefenders.v1') || 'null'); return s && s.run; });
  const rects = (p) => p.evaluate(() => {
    const r = (e) => { if (!e || e.hidden) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const skip = document.getElementById('lrn-skip');
    return { ring: r(document.querySelector('.lrn-ring')), bub: r(document.querySelector('.lrn-bub')), skip: skip && !skip.hidden ? r(skip) : null, vw: innerWidth, vh: innerHeight };
  });
  const overlap = (a, b) => !!(a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b);
  const step = (p) => p.evaluate(() => window.PDLearnUI.step);
  // Visible text set under 14 px, in one view.
  const smallText = (p, sel) => p.evaluate((s) => {
    const out = [];
    document.querySelectorAll(s + ' *').forEach((e) => {
      if (!e.getClientRects().length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
      if (e.closest('.sr-only')) return;
      const f = parseFloat(getComputedStyle(e).fontSize);
      if (f < 13.95) out.push((e.className || e.tagName) + ' ' + f.toFixed(1) + 'px');
    });
    return out;
  }, sel);

  async function playThrough(p, label, shots) {
    let guard = 0, okRing = true, okFit = true, okSkip = true, okCount = true;
    while (await step(p) < L.STEPS.length && guard++ < 40) {
      const k = await step(p);
      await p.waitForTimeout(150);
      const g = await rects(p);
      if ((await p.textContent('#lrn-n')) !== 'Step ' + (k + 1) + ' of ' + L.STEPS.length) okCount = false;
      if (!g.ring || overlap(g.ring, g.bub)) { okRing = false; console.log('  ring/bubble at step ' + (k + 1), JSON.stringify(g)); }
      if (!g.bub || g.bub.l < 0 || g.bub.r > g.vw + 0.5 || g.bub.t < 0 || g.bub.b > g.vh + 0.5) okFit = false;
      if (!g.skip || g.skip.h < 44) okSkip = false;
      if (shots && k === 2) await p.screenshot({ path: shots + '-step.png' });
      if (await p.isVisible('#lrn-next')) { await p.click('#lrn-next'); continue; }
      if (k === 6) { await p.waitForFunction(() => window.PDLearnUI.step !== 6, null, { timeout: 15000 }).catch(() => {}); continue; }
      await p.mouse.click(g.ring.l + g.ring.w / 2, g.ring.t + g.ring.h / 2);
      await p.waitForFunction((n) => window.PDLearnUI.step !== n, k, { timeout: 4000 }).catch(() => {});
    }
    check(okCount, label + ': each bubble says Step N of ' + L.STEPS.length);
    check(okRing, label + ': a ring on every step, and the bubble never covers it');
    check(okFit, label + ': the bubble stays on screen');
    check(okSkip, label + ': Skip is there on every step, 44 px tall or more');
  }

  // ---- first open: the offer, the guided turn, the end ----
  {
    const { cx, p } = await open();
    check(await p.isVisible('#lrn-offer') && (await p.textContent('#lrn-offer')).includes('Learn in 1 minute.'), 'first open: the offer shows');
    await p.screenshot({ path: path.join(OUT, 'pipdefenders-offer.png') });
    await p.click('#lrn-show');
    check(await p.evaluate(() => window.PDUI.view()) === 'game' && (await p.textContent('#lrn-say')) === L.STEPS[0].say, 'Show me: the board and step 1');
    check(JSON.stringify(await p.evaluate(() => window.PDUI.state().hand)) === JSON.stringify(L.HAND), 'the set hand');
    await p.click('#lrn-next');
    await p.mouse.click(...await p.evaluate(() => { const b = document.querySelector('#b-end').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }));
    check(await p.evaluate(() => window.PDUI.state().phase) === 'player' && await step(p) === 1, 'a tap off the ring (End turn) does nothing');
    await playThrough(p, '390', path.join(OUT, 'pipdefenders'));
    const S = await p.evaluate(() => { const s = window.PDUI.state(); return { round: s.round, al: s.play.length, mins: s.minions.map((m) => m.c) }; });
    check(S.round === 2 && S.al === 1 && S.mins[0] === L.REVEAL, 'the turn was played: an ally in, round 2, a Lost Sock came in');
    check((await p.textContent('#lrn-h')) === 'You\u2019re ready!' && await p.isVisible('#lrn-play'), 'the end: You\u2019re ready! with Play');
    await p.screenshot({ path: path.join(OUT, 'pipdefenders-ready.png') });
    check(await statsOf(p) === null && !(await saved(p)), 'the guided turn wrote no stats and no save');
    check(await ls(p, L.KEY) === '1', 'finished: marked seen');
    await p.click('#lrn-play');
    const g = await p.evaluate(() => { const s = window.PDUI.state(); return s && { r: s.round, m: s.minions.length, v: window.PDUI.view() }; });
    check(g && g.r === 1 && g.m === 0 && g.v === 'game' && !(await p.isVisible('.lrn-bub')) && !!(await saved(p)), 'Play: a normal new game starts (and saves)');
    await p.goto(GAME); await p.waitForTimeout(200);
    check(!(await p.isVisible('#lrn-offer')), 'opened again: no offer');
    await cx.close();
  }

  // ---- Skip on the offer; replay from How to play and the menu; Skip keeps the game in progress ----
  {
    const { cx, p } = await open();
    await p.click('#lrn-o-skip');
    check(!(await p.isVisible('#lrn-offer')) && await ls(p, L.KEY) === '1' && await p.evaluate(() => window.PDUI.view()) === 'home', 'Skip on the offer: Home, marked seen');
    check((await smallText(p, '#v-home')).length === 0, 'DEF-2: no text under 14 px on Home' );
    await p.click('#b-start');
    await p.waitForTimeout(300);
    const small = await smallText(p, '#v-game');
    check(small.length === 0, 'DEF-2: no text under 14 px on the board' + (small.length ? ': ' + small.slice(0, 6).join(', ') : ''));
    const before = await saved(p);
    await p.click('#b-menu');
    await p.click('[data-learn-menu]');
    check(await p.isVisible('.lrn-bub') && JSON.stringify(await p.evaluate(() => window.PDUI.state().hand)) === JSON.stringify(L.HAND), 'Learn to play in the menu: the guided turn');
    await p.click('#lrn-skip');
    check(!(await p.isVisible('.lrn-bub')) && await p.evaluate(() => window.PDUI.view()) === 'home' && await p.isVisible('#cont') &&
      JSON.stringify(await saved(p)) === JSON.stringify(before), 'Skip: Home, the game in progress kept as it was');
    await p.click('#b-how');
    await p.click('#how-learn');
    check(await p.isVisible('.lrn-bub') && await p.evaluate(() => window.PDUI.view()) === 'game', 'Learn to play in How to play');
    await p.keyboard.press('Escape');
    check(!(await p.isVisible('.lrn-bub')) && JSON.stringify(await saved(p)) === JSON.stringify(before), 'Esc leaves it, the save untouched');
    check(await statsOf(p) === null, 'still no stats');
    await cx.close();
  }

  // ---- 320 x 568, dark ----
  {
    const { cx, p } = await open({ viewport: { width: 320, height: 568 }, colorScheme: 'dark' });
    await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    check(await p.evaluate(() => { const b = document.querySelector('#lrn-offer .panel').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }), '320: the offer fits');
    check((await smallText(p, '#v-home')).length === 0, '320 DEF-2: no text under 14 px on Home');
    await p.click('#lrn-show');
    const bg = await p.evaluate(() => getComputedStyle(document.querySelector('.lrn-bub')).backgroundColor);
    const lum = (bg.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).reduce((a, b) => a + +b, 0) / 3;
    check(lum < 90, 'dark: the bubble is dark (' + bg + ')');
    const small = await smallText(p, '#v-game');
    check(small.length === 0, '320 DEF-2: no text under 14 px on the board' + (small.length ? ': ' + small.slice(0, 6).join(', ') : ''));
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '320: no sideways scroll');
    await p.click('#lrn-next');
    await p.screenshot({ path: path.join(OUT, 'pipdefenders-320-dark.png') });
    await playThrough(p, '320 dark');
    check(await p.isVisible('#lrn-play'), '320: the guided turn finishes');
    await cx.close();
  }

  // ---- iPad, reduced motion ----
  {
    const { cx, p } = await open({ viewport: { width: 1024, height: 1366 }, reducedMotion: 'reduce' });
    await p.click('#lrn-show');
    await p.waitForTimeout(100);
    check(await p.evaluate(() => getComputedStyle(document.querySelector('.lrn-ring')).animationName) === 'none', 'reduced motion: the ring does not pulse');
    await playThrough(p, 'iPad');
    await cx.close();
  }

  check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  check(outside.size === 0, 'no request off 127.0.0.1' + (outside.size ? ': ' + [...outside].join(', ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
