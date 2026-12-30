// Browser checks for Pip Rails' Learn to play (games/piprails/logic/learn.js, ui/learn.js). Called by
// tests/e2e-piprails.js once a screen size, in a context of its own (navigator.webdriver cleared, so the first-open
// offer shows): the offer, the learner round finished by tapping the ringed targets, Skip, replay from How to play
// and the Menu, no stats or save written, the bubble never on the ring, Skip 44 px+, reduced motion, no errors and
// no request off 127.0.0.1. At 390x844 it also runs at 390x664 and on an iPad, and saves the screenshots.
'use strict';
const path = require('path');
const L = require('../games/piprails/logic/learn.js');

const look = () => {
  const r = (el) => { if (!el || el.hidden) return null; const b = el.getBoundingClientRect(); return b.width ? { l: b.left, t: b.top, r: b.right, b: b.bottom, h: b.height } : null; };
  const bub = document.getElementById('learn-bubble'), ring = document.querySelector('.learn-ring');
  const G = window.RailsUI.G;
  return { bub: r(bub), ring: r(ring), skip: r(document.getElementById('learn-skip')), count: bub ? document.getElementById('learn-count').textContent : '',
    say: bub ? document.getElementById('learn-say').textContent : '', lesson: !!(G && G.lesson), view: window.RailsUI.view, vw: innerWidth, vh: innerHeight,
    sw: document.documentElement.scrollWidth, still: !!ring && (ring.classList.contains('still') || getComputedStyle(ring).animationName === 'none'),
    step: window.RailsUI.learn.step() };
};
const overlap = (a, b) => !!(a && b) && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

module.exports = async function learn(p0, t) {
  const { tag, check, sleep } = t;
  const vp = p0.viewportSize();
  const sizes = [[vp.width, vp.height, tag]];
  const big = vp.width === 390 && vp.height === 844;
  if (big) sizes.push([390, 664, '390x664'], [820, 1180, 'ipad']);
  const browser = p0.context().browser(), base = new URL('.', p0.url()).href.replace(/games\/piprails\/.*$/, 'games/piprails/');
  const origin = new URL(base).origin;
  for (const [w, h, tg] of sizes) {
    const errors = [], outside = [];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block', reducedMotion: tg === 'ipad' ? 'reduce' : 'no-preference' });
    await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('request', (r) => { const u = r.url(); if (!u.startsWith(origin + '/') && !/^(data|blob):/.test(u)) outside.push(u); });
    const shot = (n) => big && tg === tag ? p.screenshot({ path: path.join(process.env.LEARN_SHOTS || t.OUT, 'piprails-' + n + '.png') }) : null;   // LEARN_SHOTS: where the review shots go
    const stats = () => p.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return !!(a && a.games && a.games.piprails); });
    const save = () => p.evaluate(() => localStorage.getItem('og.piprails.v1'));
    const tapRing = async () => { const k = await p.evaluate(look); await p.mouse.click((k.ring.l + k.ring.r) / 2, (k.ring.t + k.ring.b) / 2); await sleep(120); };

    await p.goto(base);
    await p.waitForSelector('#learn-offer.show', { timeout: 5000 }).catch(() => {});
    check(await p.isVisible('#learn-offer.show') && /Learn in 1 minute/.test(await p.textContent('#learn-offer')), `${tg} learn: first open offers "New here? Learn in 1 minute."`);
    await shot('offer');
    await p.click('#learn-yes');
    // the whole learner round, tapping the ringed targets
    for (let i = 0; i < L.STEPS.length; i++) {
      const s = L.STEPS[i];
      await p.waitForFunction((c) => (document.getElementById('learn-count') || {}).textContent === c, L.count(i), { timeout: 4000 }).catch(() => {});
      await sleep(80);
      const k = await p.evaluate(look);
      check(k.count === L.count(i) && k.say === s.say && k.lesson && k.view === 'v-play', `${tg} learn step ${i + 1}: "${s.say}" (${k.count})`);
      check(k.bub && k.bub.t >= 0 && k.bub.b <= k.vh + 1 && k.bub.l >= 0 && k.bub.r <= k.vw + 1, `${tg} learn step ${i + 1}: bubble on screen`);
      check(k.ring && !overlap(k.bub, k.ring), `${tg} learn step ${i + 1}: the bubble never covers the ring`);
      check(k.skip && k.skip.h >= 44, `${tg} learn step ${i + 1}: Skip 44 px+`);
      if (i === 4) await shot('step');
      if (i === 0) check(tg === 'ipad' ? k.still : true, `${tg} learn: reduced motion gives a still ring`);
      if (s.next) { await p.click('#learn-next'); continue; }
      await tapRing();
      if (s.ring === 'stop') {   // Normal Click: the first tap previews, the bubble says to tap again
        const pv = await p.evaluate(look);
        check(pv.say === L.PREVIEW && pv.count === L.count(i), `${tg} learn step ${i + 1}: preview says "${L.PREVIEW}"`);
        await tapRing();
      }
    }
    await p.waitForFunction(() => /ready/.test((document.getElementById('learn-say') || {}).textContent || ''), null, { timeout: 4000 }).catch(() => {});
    let k = await p.evaluate(look);
    const G = await p.evaluate(() => window.RailsUI.G);
    check(/You.re ready!/.test(k.say) && /scored \d+ points/.test(k.say) && G.sheet.lines[0].length === 3, `${tg} learn: the end says "${k.say}"`);
    check(k.bub && k.bub.b <= k.vh + 1 && k.sw <= k.vw, `${tg} learn: the end bubble on screen, no sideways scroll`);
    check(await p.isDisabled('#p-flip'), `${tg} learn: no more cards after the learner round`);
    await shot('ready');
    check(!(await stats()) && (await save()) === null, `${tg} learn: no stats, no save written`);
    await p.click('#learn-play');
    await p.waitForSelector('#v-setup:not([hidden])', { timeout: 3000 }).catch(() => {});
    k = await p.evaluate(look);
    check(k.view === 'v-setup' && !k.lesson && !k.bub, `${tg} learn: Play opens a normal New game (${k.view})`);
    check(await p.evaluate(() => localStorage.getItem('og.piprails.learn.v1')) === '1', `${tg} learn: marked seen`);

    // a game under way: no offer; replay from the Menu and Skip leave it as it was
    await p.evaluate(() => { localStorage.removeItem('og.piprails.learn.v1'); });
    await p.goto(base);
    await p.click('#learn-no');
    await p.click('#b-new');
    const Pick = require('./e2e-piprails-pick');
    await Pick.role(p, 'solo'); await Pick.world(p, 'my');
    await p.click('[data-pen="blue"]'); await p.click('[data-goals="off"]'); await p.click('#b-start');
    await p.waitForSelector('#v-play:not([hidden])');
    await p.click('#p-flip');
    await p.evaluate(() => localStorage.removeItem('og.piprails.learn.v1'));
    await p.reload(); await sleep(300);
    check(!(await p.isVisible('#learn-offer.show')), `${tg} learn: no offer with a game under way`);
    const was = await save();
    await p.click('#b-cont');
    await p.click('#b-menu'); await p.click('#m-learn');
    k = await p.evaluate(look);
    check(k.lesson && k.count === L.count(0) && k.view === 'v-play', `${tg} learn: Menu > Learn to play starts it`);
    await p.click('#learn-next'); await p.click('#p-flip'); await sleep(100);
    await p.click('#learn-skip');
    k = await p.evaluate(look);
    check(!k.lesson && !k.bub && k.view === 'v-home' && await p.isVisible('#b-cont') && (await save()) === was, `${tg} learn: Skip goes Home with the game under way as it was`);
    // replay from How to play; Menu > New game during it asks before the saved game goes
    await p.click('#b-how'); await p.click('#how-learn');
    k = await p.evaluate(look);
    check(k.lesson && k.count === L.count(0), `${tg} learn: How to play > Learn to play starts it`);
    await p.click('#b-menu'); await p.click('#m-new');
    check(await p.isVisible('#ask.show') && !(await p.evaluate(look)).lesson && (await save()) === was, `${tg} learn: New game in the lesson ends it and asks to leave the saved game`);
    await p.click('#ask-no');
    check(!(await stats()), `${tg} learn: still no stats`);
    check(errors.length === 0, `${tg} learn: no console errors` + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    check(outside.length === 0, `${tg} learn: no request off 127.0.0.1` + (outside.length ? ': ' + outside[0] : ''));
    await ctx.close();
  }
};
