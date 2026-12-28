// Browser test for Pip Porch (games/porch), like tests/e2e-gomoku.js. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORT=8790] node tests/e2e-porch.js [outDir] [shotsDir]
// Screens at 390 and 320, light and dark; a whole talk; Wilds; Pass to; face to face; the journal; the Passport stamp
// (0 Pennies); keys; offline; 0 outside requests.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const P = require('../games/porch/porch.js');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-porch');
const SHOTS = process.argv[3] || OUT;
const PORT = freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/porch/';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
  let server = await startServer(path.dirname(ROOT), PORT);
  process.on('exit', () => { if (server) server.kill(); });
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  context.on('request', (r) => requested.add(r.url()));

  const text = (sel) => page.textContent(sel);
  const vis = (sel) => page.isVisible(sel);
  const store = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), k);
  const talk = async () => ((await store('og.porch.v1')) || {}).talk;
  // Open the game with saves set first (leave the page so its pagehide save cannot overwrite them).
  async function open(p, saves) {
    await p.goto(BASE + 'credits.html');
    await p.evaluate((s) => { for (const k in s) { if (s[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(s[k])); } }, saves || {});
    await p.goto(GAME);
    await p.waitForSelector('html[data-ready="1"]');
  }
  async function fresh(p) {
    await p.goto(BASE + 'credits.html');
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/^og\.(porch|stats|link)/.test(k)) localStorage.removeItem(k); localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); });
    await p.goto(GAME); await p.waitForSelector('html[data-ready="1"]');
  }
  // Play until a view shows (or n taps).
  async function nextUntil(sel, n) { for (let i = 0; i < (n || 60) && !(await vis(sel)); i++) await page.click('#b-next'); return vis(sel); }

  // ---- menu ----
  for (let i = 0; i < 20; i++) {
    const res = await page.goto(BASE).catch(() => null);
    if (res && res.ok()) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 15000 });
  await page.goto(BASE + '#categories');
  const card = 'a.card[href="games/porch/"]';
  check(await vis(card) && (await text(card + ' h3')) === 'Pip Porch', 'menu has a Pip Porch card in Categories');
  check(await page.locator(card + ' svg').count() >= 1, 'the card has an icon');
  const CV = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = '([^']+)'/)[1];
  check(await page.evaluate((cv) => caches.keys().then((k) => k.includes('offline-games-' + cv)), CV), 'cache offline-games-' + CV + ' is installed');

  // ---- setup ----
  await fresh(page);
  check(await page.title() === 'Pip Porch \u00b7 Pip Games', 'page title');
  check(await vis('#v-setup') && !(await vis('#resume')), 'setup first, no open talk');
  check(await page.getAttribute('[data-mode="pass"]', 'aria-checked') === 'true', 'Pass the phone picked at first');
  check(await page.getAttribute('[data-deck="family"]', 'aria-pressed') === 'true', 'Family deck at first');
  check(await page.getAttribute('[data-sw="soft"] .sw', 'aria-checked') === 'true', 'Soft mode on at first');
  check(await page.getAttribute('[data-sw="order"] .sw', 'aria-checked') === 'true', 'Levels in order on at first');
  check(await page.isDisabled('[data-sw="back"] .sw'), 'Porch Lamp back locked at first');
  check((await text('#deck-note')).includes('148 cards'), 'Family: 148 cards');
  await page.click('[data-deck="adults"]');
  check((await text('#deck-note')).includes('186 cards'), 'Adults: 186 cards');
  await page.click('[data-deck="family"]');
  for (const n of ['Maya', 'Sam', 'Ana']) { await page.fill('#name-in', n); await page.click('#name-add'); }
  const chips = await page.$$eval('#names .chip span', (a) => a.map((x) => x.textContent));
  check(JSON.stringify(chips) === JSON.stringify(['Maya', 'Sam', 'Ana']), 'names replace the placeholders, then add: ' + chips);
  await page.click('[data-sw="timer"]');
  check(await page.getAttribute('[data-sw="timer"] .sw', 'aria-checked') === 'true', 'Answer timer switch turns on');
  await page.click('[data-sw="timer"]');
  await page.click('[data-mode="solo"]');
  check(!(await vis('#su-names-s')) && !(await vis('[data-sw="soft"]')) && (await text('#b-start')) === 'Open the journal', 'Solo: no names, no talk switches, Open the journal');
  await page.click('[data-mode="pass"]');

  // ---- a whole talk ----
  await page.click('#b-start');
  check(await vis('#v-talk'), 'Start opens the card');
  check((await text('#card .lvtag')).includes('First Look') && (await text('#meta-t')).includes('card 1 of 10'), 'First Look, card 1 of 10');
  check((await text('#turn')).replace(/\s+/g, ' ').includes('Maya reads') && (await text('#turn')).includes('Sam answers'), 'turn: Maya reads, Sam answers');
  let t = await talk();
  const q1 = await text('#card .q');
  await page.click('#b-skip');
  let t2 = await talk();
  check((await text('#card .q')) !== q1 && t2.n === t.n && t2.ans === t.ans, 'Skip: another card, no count, same people');
  await page.keyboard.press('s');
  check((await talk()).n === t.n, 'key S skips');
  // Next until the first level ends.
  check(await nextUntil('#v-level', 30), 'level change after First Look');
  check((await text('#lv-name')) === 'Open Up' && (await text('#lv-was')).includes('10 cards'), 'level 2 Open Up, 10 cards done');
  await page.click('#b-lv-more');
  check(await vis('#v-talk') && (await talk()).per[0] === 13, 'A few more: 3 more First Look cards');
  check(await nextUntil('#v-level', 20), 'level change again');
  await page.click('#b-lv-go');
  check((await text('#meta-t')).includes('Open Up') && (await page.getAttribute('#v-talk', 'class')).includes('lv2'), 'Open Up starts');
  await page.click('#b-level');
  check(await vis('#v-level') && (await text('#lv-name')) === 'Look Back', 'Next level any time: to Look Back');
  await page.click('#b-lv-go');
  await page.keyboard.press('n');
  check((await talk()).n === 1 || (await talk()).card.t === 'w', 'key N is Next');
  check(await nextUntil('#b-skip[hidden]', 20), 'the ending card');
  check((await text('#card .q')).includes('person on your left') && (await text('#b-next')) === 'Finish', 'ending card, Finish');
  await page.click('#b-next');
  check(await vis('#v-end') && (await text('#end-new')).includes('New Passport stamp'), 'end: New Passport stamp');
  check(!(await page.isHidden('#end-unlock')) && (await text('#end-unlock')).includes('Porch Lamp'), 'end: Porch Lamp card back opened');
  const st = await store('og.stats.v1');
  const g = st && st.games.porch;
  check(g && g.played === 1 && g.sums.talks === 1 && g.sums.cards >= 10, 'Stats: 1 played, 1 talk, cards ' + (g && g.sums.cards));
  const ln = await store('og.link.v1');
  check(ln && ln.stamps.porch && ln.coins === 0 && ln.life === 0, 'Passport: the Pip Porch stamp, 0 Pennies');
  check(!(await talk()), 'the talk is closed');
  await page.click('#b-again');
  check(await vis('#v-setup') && !(await page.isDisabled('[data-sw="back"] .sw')), 'setup: the Porch Lamp switch is open now');
  await page.screenshot({ path: path.join(SHOTS, 'flow-setup-after-390.png') });

  // ---- Wilds: Quiet minute, Both answer, a skipped wild ----
  const base = P.newTalk({ names: ['Maya', 'Sam', 'Ana'], seed: 42 });
  for (let i = 0; i < 3; i++) P.next(base);
  base.card = { t: 'w', id: 'quiet' };
  await open(page, { 'og.porch.v1': { v: 1, set: { mode: 'pass', names: ['Maya', 'Sam', 'Ana'] }, talk: base } });
  check(await vis('#resume') && (await text('#resume-t')).includes('3 cards'), 'an open talk: Go on box');
  await page.click('#b-resume');
  check((await text('#card .q')) === 'Quiet minute' && (await text('#turn')).includes('drew a') && (await text('#b-next')) === 'Start 30 s', 'Quiet minute: Start 30 s');
  await page.click('#b-next');
  await page.waitForTimeout(1300);
  const left = +(await text('#card .timer b'));
  check((await text('#b-next')) === 'Next' && left <= 29 && left >= 26, 'the 30 s ring counts: ' + left);
  await page.click('#b-skip');
  check((await talk()).card.t === 'q', 'a skipped Wild gives a question');
  const both = JSON.parse(JSON.stringify(await talk())); both.card = { t: 'w', id: 'both' };
  await open(page, { 'og.porch.v1': { v: 1, set: { mode: 'pass', names: ['Maya', 'Sam', 'Ana'] }, talk: both } });
  await page.click('#b-resume');
  await page.click('#b-next');
  check((await text('#turn')).includes('both answer') && (await text('#card .flag')) === 'Both answer', 'Both answer: the next card says so');

  // ---- Pass to ----
  check(await vis('#b-pass'), 'Pass to someone shows with 3 names');
  const before = await talk();
  await page.click('#b-pass');
  check(await vis('#pass.show') && await page.locator('#pass-list button').count() === 2, 'Pass to: the 2 others');
  const to = +(await page.getAttribute('#pass-list button', 'data-to'));
  await page.click('#pass-list button');
  check((await talk()).to === to, 'Pass to: saved for the next card');
  await page.click('#b-next');
  const after = await talk();
  check(after.card.t === 'w' || after.ans === to, 'the next card goes to the one picked');
  check(before.ans !== to, 'not the one answering');
  // Hold Next opens it too.
  const box = await page.locator('#b-next').boundingBox();
  await page.mouse.move(box.x + 10, box.y + 10); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
  check(await vis('#pass.show'), 'hold Next: Pass to');
  await page.keyboard.press('Escape');
  check(!(await vis('#pass.show')), 'Esc closes Pass to');

  // ---- face to face ----
  await open(page, { 'og.porch.v1': { v: 1, set: { mode: 'face', names: ['Maya', 'Sam'] } } });
  await page.click('#b-start');
  check(await vis('#far') && (await text('#card2 .q')) === (await text('#card .q')), 'face to face: the card twice');
  const rot = await page.evaluate(() => getComputedStyle(document.getElementById('far')).transform);
  check(/matrix\(-1, .*-1/.test(rot), 'the far copy is upside down: ' + rot);
  const fq = await text('#card .q');
  await page.click('#b-skip2');
  check((await text('#card .q')) !== fq, 'the far Skip works');
  check((await talk()).names.length === 2, 'two names');

  // ---- journal ----
  const day = await page.evaluate(() => Stats.dayKey());
  const d0 = new Date(day + 'T12:00:00');
  const ago = (n) => { const x = new Date(d0); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  await open(page, { 'og.porch.v1': { v: 1, set: { mode: 'solo' } }, 'og.porch.journal.v1': { v: 1, notes: [{ d: ago(2), q: 'l2.3', t: 'An old note' }], days: [ago(2), ago(1)] }, 'og.link.v1': null, 'og.stats.v1': null });
  await page.click('#b-start');
  check(await vis('#v-journal') && (await text('#title')) === 'Journal' && (await text('a[data-exit]')).includes('Back'), 'journal: its own screen, Back at the top');
  check((await text('#j-list')).includes('An old note'), 'Earlier lists the old note');
  const jq = await text('#j-card .q');
  await page.click('#b-another');
  check((await text('#j-card .q')) !== jq, 'Pick another card');
  await page.fill('#j-text', 'A walk after lunch.');
  await page.click('#b-save');
  check(await vis('#v-end') && (await text('#end-t')) === 'Journal stamp' && (await text('#end-new')).includes('New Passport stamp'), '3rd journal day: the stamp');
  const ln2 = await store('og.link.v1');
  check(ln2 && ln2.stamps.porch && ln2.coins === 0, 'journal stamp: 0 Pennies');
  const js = await store('og.porch.journal.v1');
  check(js.notes.length === 2 && js.days.length === 3, 'note saved, 3 days');
  check((await store('og.stats.v1')).games.porch.sums.journal === 1, 'Stats: 1 journal day');
  await page.click('#b-again');
  check(await vis('#v-journal') && (await text('#j-done')).includes('A walk after lunch.') && !(await vis('#b-another')), 'Back to the journal: today done');
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  await page.click('#b-start');
  check((await text('#j-done')).includes('A walk after lunch.'), 'the note stays after a reload');
  await page.click('#b-edit');
  check(await vis('#j-text') && (await page.inputValue('#j-text')) === 'A walk after lunch.', 'Edit note');
  await page.click('#b-delall');
  check(await vis('#confirm.show'), 'Delete all asks first');
  await page.click('#cf-yes');
  check((await store('og.porch.journal.v1')).notes.length === 0 && (await vis('#j-empty')), 'Delete all notes: gone');
  const ss = await store('og.stats.v1');
  check(!JSON.stringify(ss).includes('A walk'), 'Stats never hold note text');
  await page.click('a[data-exit]');
  check(await vis('#v-setup'), 'Back: to setup');

  // ---- How to play ----
  await page.click('#b-how');
  check(await vis('#v-how') && (await text('#v-how')).includes('No Pennies'), 'How to play');
  await page.click('#how-back');
  check(await vis('#v-setup'), 'How to play: Back');

  // ---- effects on: the dealt back never stays ----
  await open(page, { 'og.fx.v1': { on: true }, 'og.porch.v1': { v: 1, set: { mode: 'pass' } } });
  await page.click('#b-start');
  check(await page.locator('#card .fxback').count() === 1, 'effects on: the card is dealt (back laid over)');
  await page.waitForTimeout(900);
  check(await page.locator('.fxback').count() === 0, 'effects: the back is gone after the flip');

  // ---- screens at 390 and 320, light and dark ----
  const wild = P.newTalk({ names: ['Maya', 'Sam', 'Ana'], seed: 8 }); for (let i = 0; i < 5; i++) P.next(wild); wild.card = { t: 'w', id: 'quiet' };
  const lvl = P.newTalk({ names: ['Maya', 'Sam', 'Ana'], seed: 9 }); for (let i = 0; i < 40 && lvl.pend !== 'level'; i++) P.next(lvl);
  const endc = P.newTalk({ names: ['Maya', 'Sam', 'Ana'], seed: 10 }); endc.lv = 3; endc.levels = [1, 2, 3]; endc.n = 6; P.draw(endc);
  const face = P.newTalk({ mode: 'face', names: ['Maya', 'Sam'], seed: 11 }); P.next(face); P.next(face);
  const jr = { v: 1, notes: [{ d: ago(2), q: 'l2.8', t: 'Cooking with music on. No phone.' }, { d: ago(1), q: 'l2.4', t: 'My gran, how to fold dumplings.' }], days: [ago(2), ago(1)] };
  const SCREENS = [
    ['setup', { mode: 'pass', names: ['Maya', 'Sam', 'Ana'] }, null, null],
    ['card', { mode: 'pass', names: ['Maya', 'Sam', 'Ana'], timer: true }, P.newTalk({ names: ['Maya', 'Sam', 'Ana'], seed: 3 }), '#b-resume'],
    ['wild', { mode: 'pass' }, wild, '#b-resume'],
    ['level', { mode: 'pass' }, lvl, '#b-resume'],
    ['last', { mode: 'pass' }, endc, '#b-resume'],
    ['face', { mode: 'face', names: ['Maya', 'Sam'] }, face, '#b-resume'],
    ['journal', { mode: 'solo' }, null, '#b-start'],
    ['how', { mode: 'pass' }, null, '#b-how']
  ];
  for (const th of ['light', 'dark']) {
    for (const W of [390, 320]) {
      const ctx = await browser.newContext({ viewport: { width: W, height: W === 390 ? 844 : 568 }, deviceScaleFactor: 2, colorScheme: th });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errors.push(String(e)));
      ctx.on('request', (r) => requested.add(r.url()));
      for (const [name, set, tk, click] of SCREENS) {
        await open(p, { 'og.fx.v1': { on: false }, 'og.porch.v1': { v: 1, set, talk: tk }, 'og.porch.journal.v1': jr });
        if (click) await p.click(click);
        await p.waitForTimeout(120);
        const fit = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, sh: document.documentElement.scrollHeight, h: innerHeight, theme: document.documentElement.getAttribute('data-theme') }));
        check(fit.sw <= fit.w, `${name} ${W} ${th}: no sideways scroll`);
        check(fit.theme === th, `${name} ${W} ${th}: theme ${fit.theme}`);
        if (['card', 'wild', 'level', 'last', 'face'].includes(name)) {
          // The play buttons are on screen with no scroll.
          const sel = name === 'level' ? '#b-lv-go' : '#b-next';
          const r = await p.locator(sel).boundingBox();
          check(r && r.y + r.height <= fit.h, `${name} ${W} ${th}: ${sel} on screen with no scroll`);
        }
        await p.screenshot({ path: path.join(SHOTS, `${name}-${W}-${th}.png`), fullPage: true });
      }
      // The end screen: finish the last card.
      await open(p, { 'og.fx.v1': { on: false }, 'og.porch.v1': { v: 1, set: { mode: 'pass' }, talk: endc }, 'og.link.v1': null });
      await p.click('#b-resume'); await p.click('#b-next');
      await p.waitForTimeout(120);
      check(await p.isVisible('#v-end'), `end ${W} ${th}`);
      await p.screenshot({ path: path.join(SHOTS, `end-${W}-${th}.png`), fullPage: true });
      await ctx.close();
    }
  }

  // ---- reduced motion: nothing is dealt ----
  const rctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const rp = await rctx.newPage();
  rp.on('pageerror', (e) => errors.push(String(e)));
  await open(rp, { 'og.fx.v1': { on: true }, 'og.porch.v1': null });
  await rp.click('#b-start');
  check(await rp.locator('.fxback').count() === 0 && (await rp.textContent('#card .q')).length > 5, 'reduced motion: the card is just there');
  await rctx.close();

  // ---- every file precached, no external requests ----
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precache = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => BASE + m[1]);
  const external = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
  check(external.length === 0, 'no external network requests' + (external.length ? ': ' + external : ''));
  const notPrecached = [...requested].filter((u) => u.startsWith(GAME) && !precache.includes(u.split('?')[0]));
  check(notPrecached.length === 0, 'every Pip Porch file is precached' + (notPrecached.length ? ': ' + notPrecached : ''));

  // ---- offline ----
  server.kill();
  server = null;
  await new Promise((r) => setTimeout(r, 300));
  await context.setOffline(true);
  for (const [url, sel] of [[GAME, 'html[data-ready="1"]'], [GAME + 'index.html', 'html[data-ready="1"]'], [BASE + '#categories', card]]) {
    let ok = false;
    try { await page.goto(url); await page.waitForSelector(sel, { timeout: 5000 }); ok = true; } catch (e) { /* reported */ }
    check(ok, 'offline load: ' + url.replace(BASE, './'));
  }
  await page.goto(GAME); await page.waitForSelector('html[data-ready="1"]');
  await page.click('[data-mode="pass"]'); await page.click('#b-start');
  if (await page.isVisible('#confirm.show')) await page.click('#cf-yes');   // the effects check left a talk open
  check(await page.isVisible('#v-talk'), 'offline: a talk starts');

  const realErrors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(realErrors.length === 0, 'no page errors' + (realErrors.length ? ': ' + realErrors.join(' | ') : ''));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
